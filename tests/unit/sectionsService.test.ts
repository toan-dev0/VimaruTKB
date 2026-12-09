import { mkdtemp, rm } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CurriculumCache } from '../../src/main/store/cache'
import {
  SectionsService,
  type SectionsBrowser,
  type SectionsStore
} from '../../src/main/vimaru/sectionsService'
import type { StorageState } from '../../src/main/automation/types'
import type { Section, SemesterCache } from '@shared/types'

const MODAL_HTML = readFileSync(resolve(__dirname, '../fixtures/sections.html'), 'utf8')
const MODAL_TWO_HTML = readFileSync(resolve(__dirname, '../fixtures/sections-two.html'), 'utf8')
const STATE: StorageState = {
  savedAt: '2026-12-09T00:00:00.000Z',
  cookies: [{ name: 'auth', value: 'x', domain: 'dktt.vimaru.edu.vn', path: '/' }]
}

class FakeBrowser implements SectionsBrowser {
  gotoCalls: string[] = []
  restoreCalls = 0
  failOpen = false
  async goto(url: string): Promise<void> {
    this.gotoCalls.push(url)
  }
  async waitFor(): Promise<void> {}
  async restoreState(): Promise<void> {
    this.restoreCalls += 1
  }
  async eval<T>(expression: string): Promise<T> {
    if (this.failOpen && expression.includes('querySelectorAll')) {
      throw new Error('không thấy nút xem lớp')
    }
    if (expression.includes('Lọc lớp không trùng thời gian')) return false as unknown as T
    if (expression.includes('!!document.querySelector')) return false as unknown as T
    if (expression.includes('outerHTML')) return MODAL_HTML as unknown as T
    return true as unknown as T
  }
}

class FakeStore implements SectionsStore {
  constructor(private readonly state: StorageState | null) {}
  async load(): Promise<StorageState | null> {
    return this.state
  }
}

function cacheData(overrides: Partial<SemesterCache> = {}): SemesterCache {
  return {
    regId: 'abc123',
    coursesUrl: 'https://dktt.vimaru.edu.vn/registration/abc123/courses',
    fetchedAt: '2026-12-09T00:00:00.000Z',
    semesters: [],
    sections: {},
    ...overrides
  }
}

const cachedSection: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: [],
  blocks: [],
  components: [],
  full: false
}


class RaceBrowser extends FakeBrowser {
  modalCode: string | null = null
  requested = ''
  staleChecks = 0
  override async eval<T>(expression: string): Promise<T> {
    if (expression.includes('blazored-modal-close')) {
      this.modalCode = null
      return true as unknown as T
    }
    if (expression.includes('!!document.querySelector')) {
      return (this.modalCode !== null) as unknown as T
    }
    if (expression.includes('outerHTML')) {
      return (this.modalCode === '17212' ? MODAL_TWO_HTML : MODAL_HTML) as unknown as T
    }
    if (expression.includes('const rows=Array.from')) {
      const match = expression.match(/const code="([^"]+)"/)
      if (match?.[1]) this.requested = match[1]
      if (this.modalCode === null) {
        this.modalCode = this.requested === '17212' ? '17209' : this.requested
      }
      return true as unknown as T
    }
    if (expression.includes('indexOf(')) {
      if (this.modalCode === this.requested) return true as unknown as T
      this.staleChecks += 1
      if (this.staleChecks >= 2) {
        this.modalCode = this.requested
        return true as unknown as T
      }
      return false as unknown as T
    }
    return true as unknown as T
  }
}

describe('UC-07 SectionsService', () => {
  let dir: string
  let cache: CurriculumCache

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-sections-service-'))
    cache = new CurriculumCache(dir)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('báo lỗi khi chưa có dữ liệu kỳ', async () => {
    const service = new SectionsService(cache, new FakeBrowser(), new FakeStore(STATE))
    await expect(service.loadForCourses(['17209'])).rejects.toMatchObject({ code: 'structure' })
  })

  it('dùng cache section đã có, không mở web', async () => {
    await cache.save(cacheData({ sections: { '17209': [cachedSection] } }))
    const browser = new FakeBrowser()
    const service = new SectionsService(cache, browser, new FakeStore(STATE))
    const result = await service.loadForCourses(['17209'])
    expect(result['17209']).toHaveLength(1)
    expect(browser.gotoCalls).toHaveLength(0)
  })

  it('đọc modal chỉ đọc và lưu section vào cache', async () => {
    await cache.save(cacheData())
    const browser = new FakeBrowser()
    const service = new SectionsService(cache, browser, new FakeStore(STATE))
    const result = await service.loadForCourses(['17209'])
    expect(result['17209']?.[0]?.id).toBe('N04')
    expect(browser.gotoCalls).toEqual(['https://dktt.vimaru.edu.vn/registration/abc123/courses'])
    expect(browser.restoreCalls).toBe(1)
    const reloaded = await cache.load()
    expect(reloaded?.sections['17209']).toHaveLength(1)
  })

  it('không đọc nhầm modal cũ khi mở môn kế tiếp', async () => {
    await cache.save(cacheData())
    const browser = new RaceBrowser()
    const service = new SectionsService(cache, browser, new FakeStore(STATE))
    const result = await service.loadForCourses(['17209', '17212'])
    expect(result['17209']?.[0]?.id).toBe('N04')
    expect(result['17212']?.[0]?.id).toBe('N09')
    expect(result['17212']?.[0]?.blocks[0]?.room).toBe('999-Z9')
  })

  it('môn lỗi modal bị bỏ qua, không làm hỏng cả lượt', async () => {
    await cache.save(cacheData())
    const browser = new FakeBrowser()
    browser.failOpen = true
    const service = new SectionsService(cache, browser, new FakeStore(STATE))
    const result = await service.loadForCourses(['17209'])
    expect(result['17209']).toEqual([])
  })

  it('cần phiên đăng nhập khi phải đọc web', async () => {
    await cache.save(cacheData())
    const service = new SectionsService(cache, new FakeBrowser(), new FakeStore(null))
    await expect(service.loadForCourses(['17209'])).rejects.toMatchObject({ code: 'session' })
  })
})
