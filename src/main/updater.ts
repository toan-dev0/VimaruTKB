import { app, type BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { IpcChannels, type UpdateStatus } from '@shared/ipc'

let targetWindow: BrowserWindow | null = null
let initialized = false
let lastStatus: UpdateStatus = { state: 'idle' }

function publish(status: UpdateStatus): void {
  lastStatus = status
  if (targetWindow && !targetWindow.isDestroyed()) {
    targetWindow.webContents.send(IpcChannels.updateStatus, status)
  }
}

async function check(): Promise<UpdateStatus> {
  if (!app.isPackaged) {
    publish({ state: 'disabled', message: 'Bản phát triển không kiểm tra cập nhật.' })
    return lastStatus
  }
  try {
    publish({ state: 'checking' })
    await autoUpdater.checkForUpdates()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    publish({
      state: 'error',
      message: `Không kiểm tra được cập nhật: ${message}`
    })
  }
  return lastStatus
}

export function getUpdateStatus(): UpdateStatus {
  return lastStatus
}

export async function checkForUpdates(): Promise<UpdateStatus> {
  return check()
}

export function installUpdate(): void {
  if (lastStatus.state !== 'downloaded') return
  autoUpdater.quitAndInstall()
}

export function initAutoUpdater(window: BrowserWindow): void {
  targetWindow = window
  if (!app.isPackaged) {
    publish({ state: 'disabled', message: 'Bản phát triển không kiểm tra cập nhật.' })
    return
  }
  if (initialized) {
    if (lastStatus.state !== 'idle' && lastStatus.state !== 'checking') publish(lastStatus)
    return
  }
  initialized = true

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowPrerelease = false
  autoUpdater.allowDowngrade = false

  autoUpdater.on('checking-for-update', () => publish({ state: 'checking' }))
  autoUpdater.on('update-available', (info) =>
    publish({ state: 'downloading', version: info.version, percent: 0 })
  )
  autoUpdater.on('update-not-available', () => publish({ state: 'latest' }))
  autoUpdater.on('download-progress', (progress) =>
    publish({
      state: 'downloading',
      version: lastStatus.version,
      percent: Math.max(0, Math.min(100, Math.round(progress.percent)))
    })
  )
  autoUpdater.on('update-downloaded', (info) =>
    publish({ state: 'downloaded', version: info.version })
  )
  autoUpdater.on('error', (error) => {
    const message = error instanceof Error ? error.message : String(error)
    publish({ state: 'error', message: `Không kiểm tra được cập nhật: ${message}` })
  })

  // Kiểm tra sau khi cửa sổ ổn định, không chen vào luồng đăng nhập/tải dữ liệu.
  setTimeout(() => {
    void check()
  }, 8000)
}
