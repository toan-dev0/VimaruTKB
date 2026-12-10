import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CACHE_SCHEMA_VERSION, CurriculumCache, isStale } from '../../src/main/store/cache'
import type { Section, SemesterCache } from '@shared/types'

function sampleCache(overrides: Partial<SemesterCache> = {}): SemesterCache {
  return {
    regId: 'abc123',
    coursesUrl: 'https://dktt.vimaru.edu.vn/registration/abc123/courses',
    fetchedAt: '2026-12-09T00:00:00.000Z',
    semesters: [
      {
        name: 'HỌC KỲ 4',
        courses: [
          {
            code: '17209',
            name: 'Lý thuyết đồ thị',
            credits: 3,
            status: 'open',
            semester: 'HỌC KỲ 4',
            kind: 'required'
          }
        ]
      }
    ],
    sections: {},
    ...overrides
  }
}

const sampleSection: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: ['TH1'],
  blocks: [{ day: 3, periods: [6, 7], room: '312-A4' }],
  components: [{ name: 'N04', blocks: [{ day: 3, periods: [6, 7], room: '312-A4' }], full: false }],
  teacher: 'Nguyễn Vương Thịnh',
  capacity: 40,
  enrolled: 7,
  full: false
}

describe('T-04 cache cục bộ', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-cache-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('lưu rồi đọc lại đúng dữ liệu', async () => {
    const cache = new CurriculumCache(dir)
    await cache.save(sampleCache())
    await expect(cache.load()).resolves.toEqual(sampleCache())
  })

  it('đọc offline từ cache (không cần phiên/mạng)', async () => {
    await new CurriculumCache(dir).save(sampleCache())
    const offline = new CurriculumCache(dir)
    const loaded = await offline.load()
    expect(loaded?.regId).toBe('abc123')
    expect(loaded?.semesters[0]?.courses[0]?.name).toBe('Lý thuyết đồ thị')
  })

  it('cache version cũ bị bỏ qua an toàn', async () => {
    const cache = new CurriculumCache(dir)
    await cache.save(sampleCache())
    const path = join(dir, 'curriculum.json')
    const staleEnvelope = JSON.stringify({ schemaVersion: CACHE_SCHEMA_VERSION + 999, data: {} })
    await writeFile(path, staleEnvelope, 'utf8')
    await expect(cache.load()).resolves.toBeNull()
  })

  it('file hỏng không làm hỏng UI', async () => {
    const cache = new CurriculumCache(dir)
    await cache.save(sampleCache())
    await writeFile(join(dir, 'curriculum.json'), '{not json', 'utf8')
    await expect(cache.load()).resolves.toBeNull()
  })

  it('lưu và cập nhật section theo môn', async () => {
    const cache = new CurriculumCache(dir)
    await cache.save(sampleCache())
    await cache.setSections('abc123', '17209', [sampleSection])
    const loaded = await cache.loadByRegId('abc123')
    expect(loaded?.sections['17209']).toEqual([sampleSection])
  })

  it('xoá sạch cache hiện tại và bản lưu theo kỳ', async () => {
    const cache = new CurriculumCache(dir)
    await cache.save(sampleCache())
    expect((await readdir(dir)).length).toBeGreaterThan(0)
    await cache.clear()
    await expect(cache.load()).resolves.toBeNull()
    expect((await readdir(dir)).filter((f) => f.startsWith('curriculum-'))).toHaveLength(0)
  })

  it('phát hiện dữ liệu cũ để gợi ý làm mới', () => {
    const now = Date.parse('2026-12-09T12:00:00.000Z')
    expect(
      isStale(sampleCache({ fetchedAt: '2026-12-09T05:00:00.000Z' }), now, 60 * 60 * 1000)
    ).toBe(true)
    expect(
      isStale(sampleCache({ fetchedAt: '2026-12-09T11:30:00.000Z' }), now, 60 * 60 * 1000)
    ).toBe(false)
    expect(isStale(sampleCache({ fetchedAt: 'không phải ngày' }), now)).toBe(true)
  })
})

describe('T-04 cache ghi nhiều section một lần', () => {
  it('setSectionsMany lưu nhiều môn và giữ dữ liệu cũ', async () => {
    const { mkdtemp, rm } = await import('node:fs/promises')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const dir = await mkdtemp(join(tmpdir(), 'vimaru-cache-batch-'))
    try {
      const cache = new CurriculumCache(dir)
      await cache.save(sampleCache())
      const sectionA: Section = {
        ...sampleSection,
        id: 'N01',
        courseCode: '17209'
      }
      const sectionB: Section = {
        ...sampleSection,
        id: 'N02',
        courseCode: '17212'
      }
      await cache.setSectionsMany('abc123', { '17209': [sectionA], '17212': [sectionB] })
      const loaded = await cache.load()
      expect(loaded?.sections['17209']).toEqual([sectionA])
      expect(loaded?.sections['17212']).toEqual([sectionB])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
