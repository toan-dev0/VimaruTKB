export type StoredSameSite = 'unspecified' | 'no_restriction' | 'lax' | 'strict'

export interface StoredCookie {
  name: string
  value: string
  domain: string
  path: string
  secure?: boolean
  httpOnly?: boolean
  expirationDate?: number
  sameSite?: StoredSameSite
}

export interface StorageState {
  cookies: StoredCookie[]
  savedAt: string
}

export interface AutomationPage {
  goto(url: string, timeoutMs: number): Promise<void>
  waitForSelector(selector: string, timeoutMs: number): Promise<void>
  html(): Promise<string>
  eval<T>(expression: string): Promise<T>
  fill(selector: string, value: string): Promise<void>
  click(selector: string): Promise<void>
  getCookies(): Promise<StoredCookie[]>
  setCookies(cookies: StoredCookie[]): Promise<void>
  show(): Promise<void>
  close(): Promise<void>
}

export interface AutomationDriver {
  open(): Promise<AutomationPage>
}

export const VIMARU_HOST = 'dktt.vimaru.edu.vn'
export const VIMARU_ORIGIN = `https://${VIMARU_HOST}`
