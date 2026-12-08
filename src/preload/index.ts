import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannels, type AppApi } from '@shared/ipc'

const api: AppApi = {
  ping: () => ipcRenderer.invoke(IpcChannels.appPing),
  getVersion: () => ipcRenderer.invoke(IpcChannels.appVersion)
}

contextBridge.exposeInMainWorld('api', api)
