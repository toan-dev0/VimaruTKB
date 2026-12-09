import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const SCHEMA_VERSION = 1

export interface SettingsView {
  rememberLogin: boolean
  keyringAvailable: boolean
}

export interface RememberedCredentials {
  studentId: string
  password: string
}

/** Bọc kho bảo mật của hệ điều hành (Electron safeStorage / Credential Manager / Secret Service). */
export interface Keyring {
  isAvailable(): boolean
  encrypt(text: string): string
  decrypt(payload: string): string
}

interface SettingsFile {
  schemaVersion: number
  rememberLogin: boolean
}

export class SettingsService {
  constructor(
    private readonly baseDir: string,
    private readonly keyring: Keyring,
    private readonly dataDir: string = baseDir
  ) {}

  private settingsPath(): string {
    return join(this.baseDir, 'settings.json')
  }

  private credentialsPath(): string {
    return join(this.baseDir, 'credentials.bin')
  }

  async get(): Promise<SettingsView> {
    let rememberLogin = false
    try {
      const raw = await readFile(this.settingsPath(), 'utf8')
      const parsed = JSON.parse(raw) as Partial<SettingsFile>
      if (parsed.schemaVersion === SCHEMA_VERSION) rememberLogin = parsed.rememberLogin === true
    } catch {
      rememberLogin = false
    }
    return { rememberLogin, keyringAvailable: this.keyring.isAvailable() }
  }

  async setRememberLogin(enabled: boolean): Promise<SettingsView> {
    await mkdir(this.baseDir, { recursive: true })
    const payload: SettingsFile = { schemaVersion: SCHEMA_VERSION, rememberLogin: enabled }
    const tmp = `${this.settingsPath()}.tmp`
    await writeFile(tmp, JSON.stringify(payload), 'utf8')
    await rename(tmp, this.settingsPath())
    if (!enabled) await rm(this.credentialsPath(), { force: true })
    return this.get()
  }

  /** Chỉ lưu mật khẩu (đã mã hoá kho bảo mật của hệ điều hành) khi người dùng bật nhớ đăng nhập. */
  async rememberCredentials(credentials: RememberedCredentials): Promise<void> {
    const settings = await this.get()
    if (!settings.rememberLogin || !settings.keyringAvailable) return
    const encrypted = this.keyring.encrypt(
      JSON.stringify({ studentId: credentials.studentId, password: credentials.password })
    )
    await mkdir(this.baseDir, { recursive: true })
    const tmp = `${this.credentialsPath()}.tmp`
    await writeFile(tmp, encrypted, 'utf8')
    await rename(tmp, this.credentialsPath())
  }

  async getRemembered(): Promise<RememberedCredentials | null> {
    const settings = await this.get()
    if (!settings.rememberLogin || !settings.keyringAvailable) return null
    try {
      const payload = await readFile(this.credentialsPath(), 'utf8')
      const parsed = JSON.parse(this.keyring.decrypt(payload)) as Partial<RememberedCredentials>
      if (typeof parsed.studentId !== 'string' || typeof parsed.password !== 'string') return null
      return { studentId: parsed.studentId, password: parsed.password }
    } catch {
      return null
    }
  }

  /** Xoá mật khẩu đã nhớ (giữ bật/tắt Ghi nhớ đăng nhập). */
  async forgetCredentials(): Promise<void> {
    await rm(this.credentialsPath(), { force: true })
  }

  /** Xoá dữ liệu tạm, phiên, thời gian bận, cài đặt và mục bảo mật (không lưu mật khẩu dạng văn bản thuần). */
  async clearAll(): Promise<void> {
    const target =
      /^(session\.json|settings\.json|credentials\.bin|profile\.json|donate\.json|curriculum.*\.json|blocked-.*\.json)(\.tmp)?$/
    for (const dir of new Set([this.baseDir, this.dataDir])) {
      try {
        const files = await readdir(dir)
        await Promise.all(
          files
            .filter((file) => target.test(file))
            .map((file) => rm(join(dir, file), { force: true }))
        )
      } catch {
        // Thư mục chưa tồn tại: coi như đã sạch.
      }
    }
    await rm(join(this.dataDir, 'accounts'), { recursive: true, force: true }).catch(
      () => undefined
    )
  }
}

export const SETTINGS_SCHEMA_VERSION = SCHEMA_VERSION
