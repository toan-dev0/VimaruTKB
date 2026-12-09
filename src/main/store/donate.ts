import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const SCHEMA_VERSION = 1
export const DONATE_GENERATION_THRESHOLD = 3
export const DONATE_COOLDOWN_MS = 10 * 60 * 1000

export interface DonateState {
  generationCount: number
  lastNoticeAt: string | null
  dismissedForever: boolean
}

export interface DonateRecordResult {
  state: DonateState
  shouldNotify: boolean
}

function isValidState(value: unknown): value is DonateState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<DonateState>
  return (
    typeof candidate.generationCount === 'number' &&
    Number.isFinite(candidate.generationCount) &&
    candidate.generationCount >= 0 &&
    (candidate.lastNoticeAt === null || typeof candidate.lastNoticeAt === 'string') &&
    typeof candidate.dismissedForever === 'boolean'
  )
}

/**
 * Trạng thái nhắc ủng hộ, lưu cục bộ (không tracking, không gửi mạng).
 * - Đếm số lần tạo thời khóa biểu thành công.
 * - Nhắc khi đủ 3 lần và đã qua cooldown 10 phút.
 */
export class DonateStore {
  constructor(private readonly baseDir: string) {}

  private path(): string {
    return join(this.baseDir, 'donate.json')
  }

  private empty(): DonateState {
    return { generationCount: 0, lastNoticeAt: null, dismissedForever: false }
  }

  async get(): Promise<DonateState> {
    try {
      const raw = await readFile(this.path(), 'utf8')
      const parsed = JSON.parse(raw) as { schemaVersion?: number; state?: unknown }
      if (parsed.schemaVersion !== SCHEMA_VERSION || !isValidState(parsed.state)) {
        return this.empty()
      }
      return parsed.state
    } catch {
      return this.empty()
    }
  }

  private async save(state: DonateState): Promise<void> {
    await mkdir(this.baseDir, { recursive: true })
    const tmp = `${this.path()}.tmp`
    await writeFile(tmp, JSON.stringify({ schemaVersion: SCHEMA_VERSION, state }), 'utf8')
    await rename(tmp, this.path())
  }

  async recordGeneration(now: number = Date.now()): Promise<DonateRecordResult> {
    const state = await this.get()
    if (state.dismissedForever) return { state, shouldNotify: false }

    state.generationCount += 1
    const lastNotice = state.lastNoticeAt ? Date.parse(state.lastNoticeAt) : Number.NaN
    const cooldownPassed = Number.isNaN(lastNotice) || now - lastNotice >= DONATE_COOLDOWN_MS

    if (state.generationCount >= DONATE_GENERATION_THRESHOLD && cooldownPassed) {
      state.generationCount = 0
      state.lastNoticeAt = new Date(now).toISOString()
      await this.save(state)
      return { state, shouldNotify: true }
    }

    await this.save(state)
    return { state, shouldNotify: false }
  }

  async dismiss(): Promise<DonateState> {
    const state = await this.get()
    state.dismissedForever = true
    state.generationCount = 0
    await this.save(state)
    return state
  }

  async clear(): Promise<void> {
    await rm(this.path(), { force: true })
  }
}

export const DONATE_SCHEMA_VERSION = SCHEMA_VERSION
