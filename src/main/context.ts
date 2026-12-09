import { app, safeStorage } from 'electron'
import { join } from 'node:path'
import { BrowserSession } from './automation/browserSession'
import { ElectronDriver } from './automation/electronDriver'
import { SessionStore } from './automation/sessionStore'
import { LoginService } from './auth/login'
import { CurriculumCache } from './store/cache'
import { BlockedStore } from './store/blocked'
import { SemesterService } from './vimaru/semester'
import { SectionsService } from './vimaru/sectionsService'
import { SettingsService, type Keyring } from './store/settings'
import { DonateStore, DONATE_COOLDOWN_MS, DONATE_GENERATION_THRESHOLD } from './store/donate'
import { AccountManager } from './accounts/manager'

let browserSession: BrowserSession | null = null
let accountManager: AccountManager | null = null

export function getBrowserSession(): BrowserSession {
  if (!browserSession) browserSession = new BrowserSession(new ElectronDriver())
  return browserSession
}

export function getDataDir(): string {
  return join(app.getPath('userData'), 'data')
}

export function getSessionStore(): SessionStore {
  return new SessionStore(getDataDir())
}

export function getLoginService(): LoginService {
  return new LoginService(getBrowserSession(), getSessionStore())
}

export function getCurriculumCache(): CurriculumCache {
  return new CurriculumCache(getDataDir())
}

export function getSemesterService(): SemesterService {
  return new SemesterService(getCurriculumCache(), getBrowserSession(), getSessionStore())
}

export function getBlockedStore(): BlockedStore {
  return new BlockedStore(getDataDir())
}

export function getSectionsService(): SectionsService {
  return new SectionsService(getCurriculumCache(), getBrowserSession(), getSessionStore())
}

const keyring: Keyring = {
  isAvailable: () => safeStorage.isEncryptionAvailable(),
  encrypt: (text) => safeStorage.encryptString(text).toString('base64'),
  decrypt: (payload) => safeStorage.decryptString(Buffer.from(payload, 'base64'))
}

export function getSettingsService(): SettingsService {
  return new SettingsService(getDataDir(), keyring, getDataDir())
}

export function getDonateStore(): DonateStore {
  return new DonateStore(getDataDir())
}

export function toDonateView(state: {
  generationCount: number
  lastNoticeAt: string | null
  dismissedForever: boolean
}) {
  return {
    ...state,
    threshold: DONATE_GENERATION_THRESHOLD,
    cooldownMs: DONATE_COOLDOWN_MS
  }
}

export function getDonateView(): Promise<ReturnType<typeof toDonateView>> {
  return getDonateStore().get().then(toDonateView)
}

export function getAccountManager(): AccountManager {
  if (!accountManager) {
    accountManager = new AccountManager({
      dataDir: getDataDir(),
      currentSession: getBrowserSession,
      currentSessionStore: getSessionStore,
      currentCache: getCurriculumCache,
      currentBlockedStore: getBlockedStore
    })
  }
  return accountManager
}
