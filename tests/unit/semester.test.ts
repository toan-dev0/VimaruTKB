import { mkdtemp, rm } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CurriculumCache } from '../../src/main/store/cache'
import {
  SemesterService,
  type SemesterSession,
  type SemesterSessionStore
} from '../../src/main/vimaru/semester'
import type { StorageState } from '../../src/main/automation/types'
import type { Section, SemesterCache } from '@shared/types'

const COURSES_HTML = readFileSync(resolve(__dirname, '../fixtures/curriculum.html'), 'utf8')
const HOME_HTML =
  '<html><body><a href="registration/987654/courses">Đăng ký học phần</a></body></html>'
const STATE: StorageState = {
  savedAt: '2026-12-09T00:00:00.000Z',
  cookies: [{ name: 'auth', value: 'x', domain: 'dktt.vimaru.edu.vn', path: '/' }]
}

class FakeSession implements SemesterSession {
  restoreCalls = 0
  failNetwork = false
  async restoreState(): Promise<void> {
    this.restoreCalls += 1
  }
  async readPage(url: string): Promise<string> {
    if (this.failNetwork) throw new Error('net::ERR_INTERNET_DISCONNECTED')
    return url.includes('/registration/') ? COURSES_HTML : HOME_HTML
  }
}

class FakeSessionStore implements SemesterSessionStore {
  constructor(private readonly state: StorageState | null) {}
  async load(): Promise<StorageState | null> {
    return this.state
  }
}

const sampleSection: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: [],
  blocks: [{ day: 3, periods: [6, 7], room: '312-A4' }],
  components: [],
  full: false
}

describe('UC-04 SemesterService', () => {
  let dir: string
  let cache: CurriculumCache

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-semester-'))
    cache = new CurriculumCache(dir)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('trả rỗng khi chưa có cache', async () => {
    const service = new SemesterService(cache, new FakeSession(), new FakeSessionStore(null))
    await expect(service.getCached()).resolves.toEqual({ cache: null, stale: false })
  })

  it('làm mới cần phiên đăng nhập', async () => {
    const service = new SemesterService(cache, new FakeSession(), new FakeSessionStore(null))
    await expect(service.refresh()).rejects.toMatchObject({ code: 'session' })
  })

  it('làm mới tải dữ liệu, lưu cache và đánh dấu không cũ', async () => {
    const session = new FakeSession()
    const service = new SemesterService(cache, session, new FakeSessionStore(STATE))
    const view = await service.refresh()
    expect(session.restoreCalls).toBe(1)
    expect(view.cache?.regId).toBe('987654')
    expect(view.cache?.semesters).toHaveLength(2)
    expect(view.stale).toBe(false)

    const reloaded = await cache.load()
    expect(reloaded?.semesters[0]?.courses[0]?.code).toBe('MAR101')
  })

  it('giữ section đã có khi làm mới cùng đợt', async () => {
    const existing: SemesterCache = {
      regId: '987654',
      coursesUrl: 'https://dktt.vimaru.edu.vn/registration/987654/courses',
      fetchedAt: '2026-12-09T00:00:00.000Z',
      semesters: [],
      sections: { '17209': [sampleSection] }
    }
    await cache.save(existing)
    const service = new SemesterService(cache, new FakeSession(), new FakeSessionStore(STATE))
    const view = await service.refresh()
    expect(view.cache?.sections['17209']).toEqual([sampleSection])
  })

  it('lỗi mạng khi làm mới giữ nguyên dữ liệu cũ', async () => {
    const existing: SemesterCache = {
      regId: '987654',
      coursesUrl: 'https://dktt.vimaru.edu.vn/registration/987654/courses',
      fetchedAt: '2026-12-09T00:00:00.000Z',
      semesters: [{ name: 'HỌC KỲ 4', courses: [] }],
      sections: {}
    }
    await cache.save(existing)
    const session = new FakeSession()
    session.failNetwork = true
    const service = new SemesterService(cache, session, new FakeSessionStore(STATE))
    await expect(service.refresh()).rejects.toThrow()
    const after = await cache.load()
    expect(after?.semesters[0]?.name).toBe('HỌC KỲ 4')
  })

  it('phát hiện cache cũ khi đọc', async () => {
    await cache.save({
      regId: '987654',
      coursesUrl: '',
      fetchedAt: '2020-01-01T00:00:00.000Z',
      semesters: [],
      sections: {}
    })
    const service = new SemesterService(cache, new FakeSession(), new FakeSessionStore(null))
    await expect(service.getCached()).resolves.toMatchObject({ stale: true })
  })
})
