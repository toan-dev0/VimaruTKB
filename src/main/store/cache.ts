import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { CacheEnvelope, Section, SemesterCache } from '@shared/types'

export const CACHE_SCHEMA_VERSION = 7
export const CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000

function isSemesterCache(value: unknown): value is SemesterCache {
  if (!value || typeof value !== 'object') return false
  const cache = value as Partial<SemesterCache>
  return (
    typeof cache.regId === 'string' &&
    typeof cache.coursesUrl === 'string' &&
    typeof cache.fetchedAt === 'string' &&
    Array.isArray(cache.semesters) &&
    typeof cache.sections === 'object' &&
    cache.sections !== null
  )
}

function sanitizeRegId(regId: string): string {
  return regId.replace(/[^A-Za-z0-9._-]/g, '_')
}

/**
 * Cache dữ liệu học kỳ trong userData (QĐ-05):
 * - JSON kèm schemaVersion + thời điểm tải, đọc được offline.
 * - Version cũ/hỏng: bỏ qua an toàn, UI yêu cầu tải lại.
 */
export class CurriculumCache {
  private readonly memory = new Map<string, SemesterCache>()

  constructor(private readonly baseDir: string) {}

  private currentPath(): string {
    return join(this.baseDir, 'curriculum.json')
  }

  private archivePath(regId: string): string {
    return join(this.baseDir, `curriculum-${sanitizeRegId(regId)}.json`)
  }

  private async writeAtomic(path: string, cache: SemesterCache): Promise<void> {
    await mkdir(this.baseDir, { recursive: true })
    const envelope: CacheEnvelope = { schemaVersion: CACHE_SCHEMA_VERSION, data: cache }
    const tmp = `${path}.tmp`
    await writeFile(tmp, JSON.stringify(envelope), 'utf8')
    await rename(tmp, path)
  }

  async save(cache: SemesterCache): Promise<void> {
    const current = this.currentPath()
    const archive = this.archivePath(cache.regId)
    await this.writeAtomic(current, cache)
    await this.writeAtomic(archive, cache)
    // Lần đọc kế tiếp lấy bản vừa ghi; không giữ bản cũ trong bộ nhớ.
    this.memory.delete(current)
    this.memory.delete(archive)
  }

  private async read(path: string): Promise<SemesterCache | null> {
    const cached = this.memory.get(path)
    if (cached) return cached
    try {
      const raw = await readFile(path, 'utf8')
      const parsed = JSON.parse(raw) as Partial<CacheEnvelope>
      if (parsed.schemaVersion !== CACHE_SCHEMA_VERSION) return null
      if (!isSemesterCache(parsed.data)) return null
      this.memory.set(path, parsed.data)
      return parsed.data
    } catch {
      return null
    }
  }

  async load(): Promise<SemesterCache | null> {
    return this.read(this.currentPath())
  }

  async loadByRegId(regId: string): Promise<SemesterCache | null> {
    return this.read(this.archivePath(regId))
  }

  async setSections(regId: string, courseCode: string, sections: Section[]): Promise<void> {
    await this.setSectionsMany(regId, { [courseCode]: sections })
  }

  /** Ghi nhiều môn trong một lần để tránh đọc/ghi lại toàn bộ cache mỗi môn. */
  async setSectionsMany(regId: string, sections: Record<string, Section[]>): Promise<void> {
    if (Object.keys(sections).length === 0) return
    const cache = (await this.loadByRegId(regId)) ?? (await this.load())
    if (!cache || cache.regId !== regId) return
    cache.sections = { ...cache.sections, ...sections }
    await this.save(cache)
  }

  async clear(): Promise<void> {
    this.memory.clear()
    await rm(this.currentPath(), { force: true })
    try {
      const files = await readdir(this.baseDir)
      await Promise.all(
        files
          .filter((file) => file.startsWith('curriculum-') && file.endsWith('.json'))
          .map((file) => rm(join(this.baseDir, file), { force: true }))
      )
    } catch {
      // Thư mục chưa tồn tại: coi như đã sạch.
    }
  }
}

export function isStale(
  cache: SemesterCache,
  now: number = Date.now(),
  maxAgeMs: number = CACHE_MAX_AGE_MS
): boolean {
  const fetched = Date.parse(cache.fetchedAt)
  if (Number.isNaN(fetched)) return true
  return now - fetched > maxAgeMs
}
