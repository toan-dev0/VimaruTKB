import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LOGIN_SUCCESS_SELECTOR, LoginService, type LoginSession } from '../../src/main/auth/login'
import { SessionStore } from '../../src/main/automation/sessionStore'
import type { StoredCookie, StorageState } from '../../src/main/automation/types'
import type { LoginProgress } from '@shared/ipc'

class FakeLoginSession implements LoginSession {
  calls: string[] = []
  cookies: StoredCookie[] = [
    { name: 'auth', value: 'token-123', domain: 'dktt.vimaru.edu.vn', path: '/' }
  ]
  failSuccess = false
  errorText = ''
  restored: StorageState | null = null

  async goto(): Promise<void> {
    this.calls.push('goto')
  }
  async waitFor(selector: string): Promise<void> {
    this.calls.push(`wait:${selector}`)
    if (selector === LOGIN_SUCCESS_SELECTOR && this.failSuccess) {
      throw new Error('timeout: không thấy menu')
    }
  }
  async fill(selector: string, value: string): Promise<void> {
    this.calls.push(`fill:${selector}:${value.length > 0 ? 'has-value' : 'empty'}`)
  }
  async click(selector: string): Promise<void> {
    this.calls.push(`click:${selector}`)
  }
  async eval<T>(_expression?: string): Promise<T> {
    return this.errorText as unknown as T
  }
  async captureState(): Promise<StorageState> {
    return { savedAt: '2026-12-09T00:00:00.000Z', cookies: this.cookies }
  }
  async restoreState(state: StorageState): Promise<void> {
    this.calls.push('restore')
    this.restored = state
  }
}

class QueueLoginSession extends FakeLoginSession {
  queuePolls = 2

  override async eval<T>(expression: string): Promise<T> {
    if (expression.includes('querySelector("#waiting")')) {
      const waiting = this.queuePolls > 0
      if (waiting) this.queuePolls -= 1
      return waiting as unknown as T
    }
    if (expression.includes("getElementById('state')")) {
      return {
        state: 'Bạn đang trong hàng đợi',
        position: '123',
        detail: 'Số thứ tự hiện tại.'
      } as T
    }
    return super.eval<T>()
  }
}

describe('UC-01 LoginService', () => {
  let dir: string
  let store: SessionStore

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-login-'))
    store = new SessionStore(dir)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('đăng nhập đúng thì lưu phiên (cookie) và không lưu mật khẩu', async () => {
    const session = new FakeLoginSession()
    const service = new LoginService(session, store)
    await service.login({ studentId: 'SV001', password: 'mat-khau-bi-mat' })

    expect(session.calls).toContain('click:button[type="submit"], input[type="submit"]')
    const saved = await store.load()
    expect(saved?.cookies).toEqual(session.cookies)

    const raw = await readFile(join(dir, 'session.json'), 'utf8')
    expect(raw).not.toContain('mat-khau-bi-mat')
    expect(raw.toLowerCase()).not.toContain('password')
  })

  it('báo vị trí hàng đợi rồi đăng nhập khi được admission', async () => {
    const session = new QueueLoginSession()
    const progress: LoginProgress[] = []
    const service = new LoginService(session, store, async () => undefined)

    await service.login({ studentId: 'SV001', password: 'mat-khau' }, (item) => progress.push(item))

    expect(progress.some((item) => item.phase === 'queue' && item.position === '123')).toBe(true)
    expect(progress.at(-1)?.phase).toBe('done')
    expect(session.calls).toContain('click:button[type="submit"], input[type="submit"]')
  })

  it('đăng nhập sai thì báo lỗi và không lưu phiên', async () => {
    const session = new FakeLoginSession()
    session.failSuccess = true
    session.errorText = 'Sai tên đăng nhập hoặc mật khẩu'
    const service = new LoginService(session, store)

    await expect(service.login({ studentId: 'SV001', password: 'sai' })).rejects.toThrow(
      'Sai tên đăng nhập hoặc mật khẩu'
    )
    expect(await store.load()).toBeNull()
  })

  it('khôi phục phiên đã lưu mà không cần đăng nhập lại', async () => {
    const state: StorageState = {
      savedAt: '2026-12-09T00:00:00.000Z',
      cookies: [{ name: 'auth', value: 'token', domain: 'dktt.vimaru.edu.vn', path: '/' }]
    }
    await store.save(state)
    const session = new FakeLoginSession()
    const service = new LoginService(session, store)

    await expect(service.restoreSession()).resolves.toBe(true)
    expect(session.restored).toEqual(state)
    expect(session.calls).toEqual(['restore'])
  })

  it('từ chối khi thiếu mã sinh viên hoặc mật khẩu', async () => {
    const session = new FakeLoginSession()
    const service = new LoginService(session, store)
    await expect(service.login({ studentId: '  ', password: 'x' })).rejects.toThrow(
      'Vui lòng nhập mã sinh viên và mật khẩu.'
    )
    expect(session.calls).toHaveLength(0)
  })
})
