import { app, ipcMain } from 'electron'
import { IpcChannels } from '@shared/ipc'

export function registerIpc(): void {
  ipcMain.handle(IpcChannels.appPing, () => 'pong')
  ipcMain.handle(IpcChannels.appVersion, () => app.getVersion())
}
