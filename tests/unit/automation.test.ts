import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BrowserSession } from '../../src/main/automation/browserSession'
import { AutomationError } from '../../src/main/automation/errors'
import { MemorySessionStore, SessionStore } from '../../src/main/automation/sessionStore'
import type {
  AutomationDriver,
  AutomationPage,
  StoredCookie,
  StorageState
} from '../../src/main/automation/types'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

class FakePage implements AutomationPage {
  visited: string[] = []
  cookies: StoredCookie[] = []
  failTimes = 0
  htmlValue = '<html><body>ok</body></html>'

  async goto(url: string): Promise<void> {
    this.visited.push(url)
    if (this.failTimes > 0) {
      this.failTimes -= 1
      throw new Error('ERR_CONNECTION_RESET')
    }
  }
  async waitForSelector(): Promise<void> {}
  async html(): Promise<string> {
    return this.htmlValue
  }
  async eval<T>(): Promise<T> {
    return true as unknown as T
  }
  async fill(): Promise<void> {}
  async click(): Promise<void> {}
  async getCookies(): Promise<StoredCookie[]> {
    return this.cookies
  }
  async setCookies(cookies: StoredCookie[]): Promise<void> {
    this.cookies = cookies
  }
  async show(): Promise<void> {}
  async close(): Promise<void> {}
}

class FakeDriver implements AutomationDriver {
  page = new FakePage()
  async open(): Promise<AutomationPage> {
    return this.page
  }
}

const fastSleep = async (): Promise<void> => undefined
const VIMARU_URL = 'https://dktt.vimaru.edu.vn/registration/123/courses'

describe('T-03 BrowserSession read-only', () => {
  it('đọc được DOM khi có phiên hợp lệ', async () => {
    const driver = new FakeDriver()
    const session = new BrowserSession(driver, { sleep: fastSleep })
    const html = await session.readPage(VIMARU_URL, 'table')
    expect(html).toContain('ok')
    expect(driver.page.visited).toEqual([VIMARU_URL])
    await session.close()
  })

  it('khôi phục phiên từ storage_state không cần đăng nhập lại', async () => {
    const driver = new FakeDriver()
    const session = new BrowserSession(driver, { sleep: fastSleep })
    const state: StorageState = {
      savedAt: new Date().toISOString(),
      cookies: [{ name: 'auth', value: 'abc', domain: 'dktt.vimaru.edu.vn', path: '/' }]
    }
    await session.restoreState(state)
    const captured = await session.captureState()
    expect(captured.cookies).toEqual(state.cookies)
    expect(driver.page.visited).toHaveLength(0)
    await session.close()
  })

  it('xử lý lỗi circuit có kiểm soát và retry có giới hạn', async () => {
    const driver = new FakeDriver()
    driver.page.failTimes = 1
    const session = new BrowserSession(driver, { retries: 2, sleep: fastSleep })
    await expect(session.readPage(VIMARU_URL, 'table')).resolves.toContain('ok')
    expect(driver.page.visited).toHaveLength(2)
    await session.close()
  })

  it('báo lỗi có kiểu khi vượt số lần retry', async () => {
    const driver = new FakeDriver()
    driver.page.failTimes = 5
    const session = new BrowserSession(driver, { retries: 2, sleep: fastSleep })
    await expect(session.readPage(VIMARU_URL, 'table')).rejects.toBeInstanceOf(AutomationError)
    expect(driver.page.visited).toHaveLength(3)
    await session.close()
  })

  it('retry với backoff lũy thừa có giới hạn', async () => {
    const driver = new FakeDriver()
    driver.page.failTimes = 5
    const delays: number[] = []
    const session = new BrowserSession(driver, {
      retries: 3,
      sleep: async (ms: number) => {
        delays.push(ms)
      }
    })
    await expect(session.readPage(VIMARU_URL, 'table')).rejects.toBeInstanceOf(AutomationError)
    expect(delays).toEqual([300, 600, 1200])
    await session.close()
  })

  it('chặn truy cập ra ngoài dktt.vimaru.edu.vn', async () => {
    const driver = new FakeDriver()
    const session = new BrowserSession(driver, { sleep: fastSleep })
    await expect(session.readPage('https://example.com/x', 'table')).rejects.toMatchObject({
      code: 'structure'
    })
    expect(driver.page.visited).toHaveLength(0)
    await session.close()
  })

  it('mã nguồn automation không có thao tác ghi', () => {
    const dir = resolve(__dirname, '../../src/main/automation')
    const files = readdirSync(dir).filter((f) => f.endsWith('.ts'))
    for (const file of files) {
      const source = readFileSync(join(dir, file), 'utf8')
      expect(source).not.toMatch(/click\([^)]*(Đổi lịch|Hủy đăng ký|Đăng ký)/)
      expect(source).not.toMatch(/register|unregister|cancelRegistration/i)
    }
  })
})

describe('T-03 SessionStore', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-session-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('lưu và khôi phục storage_state', async () => {
    const store = new SessionStore(dir)
    const state: StorageState = {
      savedAt: '2026-12-09T00:00:00.000Z',
      cookies: [{ name: 'auth', value: 'token', domain: 'dktt.vimaru.edu.vn', path: '/' }]
    }
    await store.save(state)
    const loaded = await store.load()
    expect(loaded).toEqual(state)

    const text = await readFile(join(dir, 'session.json'), 'utf8')
    expect(text.toLowerCase()).not.toContain('password')
    expect(text).not.toContain('mật khẩu')
  })

  it('xoá được phiên đã lưu', async () => {
    const store = new SessionStore(dir)
    await store.save({ savedAt: 'x', cookies: [] })
    await store.clear()
    expect(await store.load()).toBeNull()
  })

  it('bỏ qua file phiên sai schema một cách an toàn', async () => {
    const store = new SessionStore(dir)
    await store.save({ savedAt: 'x', cookies: [] })
    const { writeFile } = await import('node:fs/promises')
    await writeFile(join(dir, 'session.json'), JSON.stringify({ schemaVersion: 999 }), 'utf8')
    expect(await store.load()).toBeNull()
  })
})

describe('UC-13 phiên trong RAM cho tài khoản nhóm', () => {
  it('lưu/đọc/xoá không ghi ra đĩa', async () => {
    const store = new MemorySessionStore()
    await expect(store.load()).resolves.toBeNull()
    await store.save({
      savedAt: '2026-12-09T00:00:00.000Z',
      cookies: [{ name: 'auth', value: 'x', domain: 'dktt.vimaru.edu.vn', path: '/' }]
    })
    await expect(store.load()).resolves.toMatchObject({ cookies: [{ name: 'auth' }] })
    await store.clear()
    await expect(store.load()).resolves.toBeNull()
  })
})
