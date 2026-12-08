import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannels, type AppApi, type LoginCredentials, type LoginResult } from '@shared/ipc'

const api: AppApi = {
  ping: () => ipcRenderer.invoke(IpcChannels.appPing),
  getVersion: () => ipcRenderer.invoke(IpcChannels.appVersion),
  login: (credentials: LoginCredentials) =>
    ipcRenderer.invoke(IpcChannels.authLogin, credentials) as Promise<LoginResult>,
  restoreSession: () => ipcRenderer.invoke(IpcChannels.authRestore),
  getSemester: () => ipcRenderer.invoke(IpcChannels.semesterGet),
  refreshSemester: () => ipcRenderer.invoke(IpcChannels.semesterRefresh)
}

contextBridge.exposeInMainWorld('api', api)
