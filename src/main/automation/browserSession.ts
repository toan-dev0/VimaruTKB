import { AutomationError, toAutomationError } from './errors'
import type { AutomationDriver, AutomationPage, StorageState } from './types'
import { VIMARU_HOST, VIMARU_ORIGIN } from './types'

export interface BrowserSessionOptions {
  timeoutMs?: number
  retries?: number
  allowedHosts?: string[]
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Lớp automation READ-ONLY (QĐ-06):
 * - Chỉ mở trang ẩn, chờ theo selector (không dùng networkidle vì Blazor giữ WebSocket).
 * - Không có lệnh nào nhắm tới nút ghi (Đăng ký / Đổi lịch / Hủy đăng ký).
 * - Mọi thao tác chỉ đọc DOM/text để trả cho tầng service.
 */
export class BrowserSession {
  private page: AutomationPage | null = null
  private readonly timeoutMs: number
  private readonly retries: number
  private readonly allowedHosts: string[]
  private readonly sleep: (ms: number) => Promise<void>

  constructor(
    private readonly driver: AutomationDriver,
    options: BrowserSessionOptions = {}
  ) {
    this.timeoutMs = options.timeoutMs ?? 15_000
    this.retries = options.retries ?? 2
    this.allowedHosts = options.allowedHosts ?? [VIMARU_HOST]
    this.sleep = options.sleep ?? defaultSleep
  }

  async open(): Promise<void> {
    if (!this.page) this.page = await this.driver.open()
  }

  private requirePage(): AutomationPage {
    if (!this.page) throw new AutomationError('session', 'Chưa mở phiên automation.')
    return this.page
  }

  assertAllowedUrl(url: string): void {
    let host: string
    try {
      host = new URL(url).hostname
    } catch {
      throw new AutomationError('structure', `URL không hợp lệ: ${url}`)
    }
    if (!this.allowedHosts.includes(host)) {
      throw new AutomationError(
        'structure',
        `Chặn truy cập ra ngoài dktt.vimaru.edu.vn (host: ${host}).`
      )
    }
  }

  async goto(url: string): Promise<void> {
    this.assertAllowedUrl(url)
    await this.open()
    await this.requirePage().goto(url, this.timeoutMs)
  }

  async waitFor(selector: string): Promise<void> {
    await this.requirePage().waitForSelector(selector, this.timeoutMs)
  }

  async html(): Promise<string> {
    return this.requirePage().html()
  }

  /** Hiển thị cửa sổ automation để người dùng xem hàng đợi/đăng ký. */
  async show(): Promise<void> {
    if (!this.page) await this.open()
    await this.requirePage().show()
  }

  async eval<T>(expression: string): Promise<T> {
    return this.requirePage().eval<T>(expression)
  }

  async fill(selector: string, value: string): Promise<void> {
    await this.requirePage().fill(selector, value)
  }

  async click(selector: string): Promise<void> {
    await this.requirePage().click(selector)
  }

  /**
   * Mở một URL, chờ selector rồi trả HTML. Có retry có giới hạn khi circuit/mạng đứt.
   */
  async readPage(url: string, selector: string): Promise<string> {
    this.assertAllowedUrl(url)
    let lastError: AutomationError | null = null
    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      try {
        await this.open()
        const page = this.requirePage()
        await page.goto(url, this.timeoutMs)
        await page.waitForSelector(selector, this.timeoutMs)
        return await page.html()
      } catch (error) {
        lastError = toAutomationError(error, 'circuit')
        if (attempt < this.retries) await this.sleep(Math.min(300 * 2 ** attempt, 2000))
      }
    }
    throw lastError ?? new AutomationError('circuit', 'Không đọc được trang Vimaru.')
  }

  async captureState(): Promise<StorageState> {
    const cookies = await this.requirePage().getCookies()
    return { cookies, savedAt: new Date().toISOString() }
  }

  async restoreState(state: StorageState): Promise<void> {
    await this.open()
    await this.requirePage().setCookies(state.cookies)
  }

  /** Đăng xuất khỏi Vimaru (best-effort), dùng link Thoát thật nếu có. */
  async logout(): Promise<void> {
    try {
      await this.open()
      const href = await this.requirePage().eval<string | null>(
        `(function(){const links=[...document.querySelectorAll('a[href]')];const found=links.find(function(a){return /logout/i.test(a.getAttribute('href')||'')});return found?found.getAttribute('href'):null})()`
      )
      if (href && !/^javascript:/i.test(href)) {
        const target = new URL(href, VIMARU_ORIGIN).href
        this.assertAllowedUrl(target)
        await this.goto(target)
        return
      }
    } catch {
      // Không đọc được link Thoát: thử URL chuẩn bên dưới.
    }
    try {
      await this.goto(`${VIMARU_ORIGIN}/logout`)
    } catch {
      // Trang có thể không có /logout; phiên vẫn được xoá cục bộ.
    }
  }

  async close(): Promise<void> {
    if (this.page) {
      await this.page.close()
      this.page = null
    }
  }
}
