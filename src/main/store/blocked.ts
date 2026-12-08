import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Block } from '@shared/types'

const SCHEMA_VERSION = 1

function sanitizeRegId(regId: string): string {
  return regId.replace(/[^A-Za-z0-9._-]/g, '_')
}

export function sanitizeBlocked(value: unknown): Block[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: Block[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const block = item as Partial<Block>
    if (!Number.isInteger(block.day) || (block.day as number) < 2 || (block.day as number) > 7) {
      continue
    }
    if (!Array.isArray(block.periods)) continue
    const periods = [
      ...new Set(
        block.periods.filter(
          (period): period is number => Number.isInteger(period) && period >= 1 && period <= 10
        )
      )
    ].sort((a, b) => a - b)
    if (periods.length === 0) continue
    const key = `${block.day}|${periods.join(',')}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ day: block.day as number, periods })
  }
  return result
}

export class BlockedStore {
  constructor(private readonly baseDir: string) {}

  private path(regId: string): string {
    return join(this.baseDir, `blocked-${sanitizeRegId(regId)}.json`)
  }

  async load(regId: string): Promise<Block[]> {
    try {
      const raw = await readFile(this.path(regId), 'utf8')
      const parsed = JSON.parse(raw) as { schemaVersion?: number; cells?: unknown }
      if (parsed.schemaVersion !== SCHEMA_VERSION) return []
      return sanitizeBlocked(parsed.cells)
    } catch {
      return []
    }
  }

  async save(regId: string, cells: Block[]): Promise<void> {
    await mkdir(this.baseDir, { recursive: true })
    const path = this.path(regId)
    const tmp = `${path}.tmp`
    await writeFile(
      tmp,
      JSON.stringify({ schemaVersion: SCHEMA_VERSION, cells: sanitizeBlocked(cells) }),
      'utf8'
    )
    await rename(tmp, path)
  }

  async clear(regId: string): Promise<void> {
    await rm(this.path(regId), { force: true })
  }
}

export const BLOCKED_SCHEMA_VERSION = SCHEMA_VERSION
