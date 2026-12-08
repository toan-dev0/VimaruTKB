import type { BrowserSession } from '../automation/browserSession'
import { AutomationError } from '../automation/errors'
import type { SessionStateStore } from '../automation/sessionStore'
import type { StorageState } from '../automation/types'

export const VIMARU_LOGIN_URL = 'https://dktt.vimaru.edu.vn/'
export const LOGIN_NAME_SELECTOR = '#name'
export const LOGIN_PASSWORD_SELECTOR = '#password'
export const LOGIN_SUBMIT_SELECTOR = 'button[type="submit"], input[type="submit"]'
export const LOGIN_SUCCESS_SELECTOR = 'a[href*="registration"], nav'
export const LOGIN_ERROR_SELECTOR = '.validation-summary-errors, .alert-danger, .text-danger'

export interface LoginCredentials {
  studentId: string
  password: string
}

export type LoginSession = Pick<
  BrowserSession,
  'goto' | 'waitFor' | 'fill' | 'click' | 'eval' | 'captureState' | 'restoreState'
>

export class LoginService {
  constructor(
    private readonly session: LoginSession,
    private readonly store: SessionStateStore
  ) {}

  async login(credentials: LoginCredentials): Promise<void> {
    const studentId = credentials.studentId?.trim()
    const password = credentials.password
    if (!studentId || !password) {
      throw new AutomationError('session', 'Vui lòng nhập mã sinh viên và mật khẩu.')
    }

    await this.session.goto(VIMARU_LOGIN_URL)
    await this.session.waitFor(LOGIN_NAME_SELECTOR)
    await this.session.fill(LOGIN_NAME_SELECTOR, studentId)
    await this.session.fill(LOGIN_PASSWORD_SELECTOR, password)
    await this.session.click(LOGIN_SUBMIT_SELECTOR)

    try {
      await this.session.waitFor(LOGIN_SUCCESS_SELECTOR)
    } catch {
      const detail = await this.readLoginError()
      throw new AutomationError(
        'session',
        detail ||
          'Đăng nhập thất bại: sai mã sinh viên/mật khẩu, tài khoản bị khoá hoặc trang đổi form.'
      )
    }

    // Chỉ lưu cookie (storage_state); mật khẩu không bao giờ ghi ra đĩa.
    const state: StorageState = await this.session.captureState()
    await this.store.save(state)
  }

  private async readLoginError(): Promise<string> {
    try {
      return await this.session.eval<string>(
        `(function(){const el=document.querySelector(${JSON.stringify(
          LOGIN_ERROR_SELECTOR
        )});return el?el.textContent.trim():''})()`
      )
    } catch {
      return ''
    }
  }

  async restoreSession(): Promise<boolean> {
    const state = await this.store.load()
    if (!state) return false
    await this.session.restoreState(state)
    return true
  }
}
