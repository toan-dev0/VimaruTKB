import type { BrowserSession } from '../automation/browserSession'
import { AutomationError } from '../automation/errors'
import type { SessionStateStore } from '../automation/sessionStore'
import type { StorageState } from '../automation/types'
import type { LoginProgress } from '@shared/ipc'

export const VIMARU_LOGIN_URL = 'https://dktt.vimaru.edu.vn/'
export const LOGIN_NAME_SELECTOR = '#name'
export const LOGIN_PASSWORD_SELECTOR = '#password'
export const LOGIN_SUBMIT_SELECTOR = 'button[type="submit"], input[type="submit"]'
export const LOGIN_SUCCESS_SELECTOR = 'a[href*="registration"], nav'
export const LOGIN_ERROR_SELECTOR = '.validation-summary-errors, .alert-danger, .text-danger'
export const LOGIN_WAIT_SELECTOR = '#waiting, #name, .dktt-notice, #dktt-notice-title'
export const QUEUE_TIMEOUT_MS = 15 * 60 * 1000

export interface LoginCredentials {
  studentId: string
  password: string
}

export type LoginSession = Pick<
  BrowserSession,
  'goto' | 'waitFor' | 'fill' | 'click' | 'eval' | 'captureState' | 'restoreState'
> & { show?: () => Promise<void> }

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

interface QueueInfo {
  state: string
  position: string
  detail: string
}

export class LoginService {
  constructor(
    private readonly session: LoginSession,
    private readonly store: SessionStateStore,
    private readonly sleep: (ms: number) => Promise<void> = defaultSleep
  ) {}

  async login(
    credentials: LoginCredentials,
    onProgress?: (progress: LoginProgress) => void
  ): Promise<void> {
    const studentId = credentials.studentId?.trim()
    const password = credentials.password
    if (!studentId || !password) {
      throw new AutomationError('session', 'Vui lòng nhập mã sinh viên và mật khẩu.')
    }

    if (this.session.show) await this.session.show().catch(() => undefined)
    onProgress?.({
      phase: 'logging-in',
      message: 'Đang mở trang đăng nhập Vimaru…'
    })
    await this.session.goto(VIMARU_LOGIN_URL)
    await this.waitForLoginOrQueue(onProgress)
    onProgress?.({
      phase: 'logging-in',
      message: 'Đã vào trang đăng nhập, đang gửi thông tin…'
    })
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
    onProgress?.({ phase: 'done', message: 'Đăng nhập thành công.' })
  }

  /**
   * Vimaru có phòng chờ (admission). Chờ tới khi form đăng nhập xuất hiện,
   * đồng thời báo vị trí hàng đợi để UI hiển thị.
   */
  private async waitForLoginOrQueue(onProgress?: (progress: LoginProgress) => void): Promise<void> {
    const deadline = Date.now() + QUEUE_TIMEOUT_MS
    for (;;) {
      try {
        await this.session.waitFor(LOGIN_WAIT_SELECTOR)
      } catch {
        if (Date.now() >= deadline) {
          throw new AutomationError(
            'session',
            'Hết thời gian chờ hàng đợi. Vui lòng thử đăng nhập lại.'
          )
        }
        await this.sleep(1000)
        continue
      }

      let waiting: unknown = false
      try {
        waiting = await this.session.eval<boolean>('!!document.querySelector("#waiting")')
      } catch {
        // Không đọc được DOM (trang đang reload): coi như chưa có hàng đợi.
      }
      if (waiting !== true) {
        let notice: unknown = false
        try {
          notice =
            (await this.session.eval<boolean>(
              '!!document.querySelector(".dktt-notice, #dktt-notice-title")'
            )) === true
        } catch {
          // Không đọc được DOM: bỏ qua kiểm tra notice.
        }
        if (notice) {
          throw new AutomationError(
            'not-open',
            'Vimaru đang báo "Chưa thể truy cập đăng ký học phần". Vui lòng thử lại sau hoặc khi đến đợt đăng ký.'
          )
        }
        return
      }

      if (Date.now() >= deadline) {
        throw new AutomationError('session', 'Hết thời gian chờ hàng đợi. Vui lòng thử lại.')
      }

      let info: QueueInfo | null = null
      try {
        info = await this.session.eval<QueueInfo>(
          `(function(){const s=document.getElementById('state');const p=document.getElementById('position');const d=document.getElementById('detail');return {state:s?s.textContent.trim():'',position:p?p.textContent.trim():'',detail:d?d.textContent.trim():''}})()`
        )
      } catch {
        // Trang đang reload khi được admission; thử lại.
      }
      if (info) {
        onProgress?.({
          phase: 'queue',
          message: info.state || 'Bạn đang trong hàng đợi',
          queueState: info.state,
          position: info.position,
          detail: info.detail
        })
      }
      await this.sleep(2000)
    }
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
