import { app, type BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { access, chmod, copyFile, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { IpcChannels, type UpdateStatus } from '@shared/ipc'

let targetWindow: BrowserWindow | null = null
let initialized = false
let lastStatus: UpdateStatus = { state: 'idle' }
let downloadedFile: string | null = null
let installing = false

function publish(status: UpdateStatus): void {
  lastStatus = status
  if (targetWindow && !targetWindow.isDestroyed()) {
    targetWindow.webContents.send(IpcChannels.updateStatus, status)
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function unsupportedMessage(): string {
  return process.platform === 'linux'
    ? 'Bản cài .deb không hỗ trợ tự cập nhật. Vui lòng tải bản AppImage mới từ GitHub Releases.'
    : 'Bản cài này không hỗ trợ tự cập nhật.'
}

async function check(): Promise<UpdateStatus> {
  if (!app.isPackaged) {
    publish({ state: 'disabled', message: 'Bản phát triển không kiểm tra cập nhật.' })
    return lastStatus
  }
  try {
    publish({ state: 'checking' })
    const result = await autoUpdater.checkForUpdates()
    if (result === null) {
      publish({ state: 'disabled', message: unsupportedMessage() })
    }
  } catch (error) {
    publish({
      state: 'error',
      message: `Không kiểm tra được cập nhật: ${errorMessage(error)}`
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

/**
 * Linux/AppImage: electron-updater chạy bản mới trước khi tiến trình cũ thoát,
 * dễ hỏng khi app đã dùng lâu (còn cửa sổ ẩn/khóa profile). Tự cài rồi để một
 * tiến trình tách rời chờ app thoát hẳn mới khởi động lại.
 */
async function installLinuxAppImage(): Promise<void> {
  const appImage = process.env.APPIMAGE
  if (!appImage) {
    publish({ state: 'disabled', message: unsupportedMessage() })
    return
  }
  const source = downloadedFile
  if (!source) {
    publish({
      state: 'error',
      message: 'Chưa tìm thấy tệp cập nhật đã tải. Vui lòng kiểm tra lại.'
    })
    return
  }

  const temp = `${appImage}.update-${process.pid}`
  installing = true
  try {
    await access(source, constants.R_OK)
    await access(dirname(appImage), constants.W_OK)
    await copyFile(source, temp)
    await chmod(temp, 0o755)
    await rename(temp, appImage)

    const logPath = join(app.getPath('userData'), 'update.log')
    const script = [
      'while kill -0 "$1" 2>/dev/null; do sleep 0.2; done',
      'sleep 0.4',
      'nohup env -u APPDIR -u APPIMAGE "$2" >>"$3" 2>&1 &'
    ].join('\n')
    const child = spawn(
      '/bin/sh',
      ['-c', script, 'vimaru-tkb-update', String(process.pid), appImage, logPath],
      { detached: true, stdio: 'ignore' }
    )
    child.unref()

    autoUpdater.autoInstallOnAppQuit = false
    app.exit(0)
  } catch (error) {
    installing = false
    await rm(temp, { force: true }).catch(() => undefined)
    publish({
      state: 'error',
      message: `Không cài được bản cập nhật: ${errorMessage(error)}`
    })
  }
}

export async function installUpdate(): Promise<void> {
  if (installing) return
  if (lastStatus.state !== 'downloaded') {
    publish({ state: 'error', message: 'Chưa có bản cập nhật nào được tải xong.' })
    return
  }
  if (process.platform === 'linux' && process.env.APPIMAGE) {
    await installLinuxAppImage()
    return
  }

  installing = true
  try {
    autoUpdater.quitAndInstall(false, true)
  } catch (error) {
    installing = false
    publish({
      state: 'error',
      message: `Không khởi động được bản cập nhật: ${errorMessage(error)}`
    })
  }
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
  autoUpdater.autoInstallOnAppQuit = process.platform !== 'linux'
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
  autoUpdater.on('update-downloaded', (info) => {
    downloadedFile = info.downloadedFile
    publish({ state: 'downloaded', version: info.version })
  })
  autoUpdater.on('error', (error) => {
    const prefix = installing ? 'Không cài được bản cập nhật' : 'Không kiểm tra được cập nhật'
    installing = false
    publish({
      state: 'error',
      message: `${prefix}: ${errorMessage(error)}`
    })
  })

  // Kiểm tra ngay khi mở app; không chặn renderer hay luồng đăng nhập.
  void check()
}
