import { app } from 'electron'
import { join } from 'node:path'
import { BrowserSession } from './automation/browserSession'
import { ElectronDriver } from './automation/electronDriver'
import { SessionStore } from './automation/sessionStore'
import { LoginService } from './auth/login'
import { CurriculumCache } from './store/cache'
import { BlockedStore } from './store/blocked'
import { SemesterService } from './vimaru/semester'
import { SectionsService } from './vimaru/sectionsService'

let browserSession: BrowserSession | null = null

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
