import { BrowserWindow } from 'electron'
import type { AutomationDriver, AutomationPage, StoredCookie } from './types'

const PARTITION = 'persist:vimaru'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

class ElectronPage implements AutomationPage {
  constructor(private readonly win: BrowserWindow) {}

  async goto(url: string, timeoutMs: number): Promise<void> {
    const timer = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout: tải trang quá lâu')), timeoutMs)
    )
    try {
      await Promise.race([this.win.loadURL(url), timer])
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (!/ERR_ABORTED/.test(message)) throw error
    }
  }

  async waitForSelector(selector: string, timeoutMs: number): Promise<void> {
    const deadline = Date.now() + timeoutMs
    const expression = `(function(){try{return !!document.querySelector(${JSON.stringify(
      selector
    )})}catch(e){return false}})()`
    while (Date.now() < deadline) {
      const found = await this.win.webContents.executeJavaScript(expression, true)
      if (found === true) return
      await delay(150)
    }
    throw new Error(`timeout: không thấy selector ${selector}`)
  }

  async html(): Promise<string> {
    return this.win.webContents.executeJavaScript('document.documentElement.outerHTML', true)
  }

  async eval<T>(expression: string): Promise<T> {
    return this.win.webContents.executeJavaScript(expression, true) as Promise<T>
  }

  async fill(selector: string, value: string): Promise<void> {
    const expression = `(function(){const el=document.querySelector(${JSON.stringify(
      selector
    )});if(!el)throw new Error('không thấy '+${JSON.stringify(
      selector
    )});el.focus();el.value=${JSON.stringify(
      value
    )};el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true})()`
    await this.win.webContents.executeJavaScript(expression, true)
  }

  async click(selector: string): Promise<void> {
    const expression = `(function(){const el=document.querySelector(${JSON.stringify(
      selector
    )});if(!el)throw new Error('không thấy '+${JSON.stringify(
      selector
    )});el.click();return true})()`
    await this.win.webContents.executeJavaScript(expression, true)
  }

  async getCookies(): Promise<StoredCookie[]> {
    const cookies = await this.win.webContents.session.cookies.get({})
    return cookies.map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
      domain: cookie.domain ?? 'dktt.vimaru.edu.vn',
      path: cookie.path ?? '/',
      secure: cookie.secure,
      httpOnly: cookie.httpOnly,
      expirationDate: cookie.expirationDate,
      sameSite: cookie.sameSite
    }))
  }

  async setCookies(cookies: StoredCookie[]): Promise<void> {
    for (const cookie of cookies) {
      const host = cookie.domain.replace(/^\./, '')
      // Cookie host-only (domain không có dấu chấm đầu) phải bỏ `domain`;
      // cookie domain (bắt đầu bằng '.') mới truyền domain để giữ đúng phạm vi.
      const details = {
        url: `https://${host}${cookie.path}`,
        name: cookie.name,
        value: cookie.value,
        path: cookie.path,
        secure: cookie.secure,
        httpOnly: cookie.httpOnly,
        expirationDate: cookie.expirationDate,
        sameSite: cookie.sameSite
      } as Parameters<typeof this.win.webContents.session.cookies.set>[0]
      if (cookie.domain.startsWith('.')) details.domain = cookie.domain
      await this.win.webContents.session.cookies.set(details)
    }
  }

  async show(): Promise<void> {
    if (!this.win.isDestroyed()) {
      this.win.show()
      this.win.focus()
    }
  }

  async close(): Promise<void> {
    if (!this.win.isDestroyed()) this.win.destroy()
  }
}

export class ElectronDriver implements AutomationDriver {
  constructor(private readonly partition: string = PARTITION) {}

  async open(): Promise<AutomationPage> {
    const win = new BrowserWindow({
      show: false,
      width: 1280,
      height: 900,
      webPreferences: {
        partition: this.partition,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    })
    win.webContents.setAudioMuted(true)
    return new ElectronPage(win)
  }
}

export const AUTOMATION_PARTITION = PARTITION
