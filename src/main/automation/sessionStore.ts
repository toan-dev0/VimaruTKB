import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { StorageState } from './types'

const SCHEMA_VERSION = 2

interface SessionFile {
  schemaVersion: number
  storageState: StorageState
}

export interface SessionStateStore {
  save(state: StorageState): Promise<void>
  load(): Promise<StorageState | null>
  clear(): Promise<void>
}

export class SessionStore implements SessionStateStore {
  constructor(private readonly baseDir: string) {}

  private filePath(): string {
    return join(this.baseDir, 'session.json')
  }

  async save(state: StorageState): Promise<void> {
    await mkdir(this.baseDir, { recursive: true })
    const payload: SessionFile = { schemaVersion: SCHEMA_VERSION, storageState: state }
    const tmp = `${this.filePath()}.tmp`
    await writeFile(tmp, JSON.stringify(payload), 'utf8')
    await rename(tmp, this.filePath())
  }

  async load(): Promise<StorageState | null> {
    try {
      const raw = await readFile(this.filePath(), 'utf8')
      const parsed = JSON.parse(raw) as Partial<SessionFile>
      if (parsed.schemaVersion !== SCHEMA_VERSION) return null
      const state = parsed.storageState
      if (!state || !Array.isArray(state.cookies)) return null
      return state
    } catch {
      return null
    }
  }

  async clear(): Promise<void> {
    await rm(this.filePath(), { force: true })
  }
}

export const SESSION_SCHEMA_VERSION = SCHEMA_VERSION


/** Phiên chỉ trong RAM cho tài khoản thêm vào nhóm (không ghi cookie ra đĩa). */
export class MemorySessionStore implements SessionStateStore {
  private state: StorageState | null = null

  async save(state: StorageState): Promise<void> {
    this.state = { cookies: state.cookies.map((cookie) => ({ ...cookie })), savedAt: state.savedAt }
  }

  async load(): Promise<StorageState | null> {
    return this.state
  }

  async clear(): Promise<void> {
    this.state = null
  }
}
