import { contextBridge, ipcRenderer } from 'electron'
import {
  IpcChannels,
  type AppApi,
  type LoginCredentials,
  type LoginResult,
  type SolvePayload,
  type ReceiptPayload
} from '@shared/ipc'
import type { Block } from '@shared/types'

const api: AppApi = {
  ping: () => ipcRenderer.invoke(IpcChannels.appPing),
  getVersion: () => ipcRenderer.invoke(IpcChannels.appVersion),
  login: (credentials: LoginCredentials) =>
    ipcRenderer.invoke(IpcChannels.authLogin, credentials) as Promise<LoginResult>,
  restoreSession: () => ipcRenderer.invoke(IpcChannels.authRestore),
  getSemester: () => ipcRenderer.invoke(IpcChannels.semesterGet),
  refreshSemester: () => ipcRenderer.invoke(IpcChannels.semesterRefresh),
  getBlocked: () => ipcRenderer.invoke(IpcChannels.blockedGet),
  saveBlocked: (cells: Block[]) => ipcRenderer.invoke(IpcChannels.blockedSave, cells),
  runSolver: (payload: SolvePayload) => ipcRenderer.invoke(IpcChannels.solveRun, payload),
  openRegistration: () => ipcRenderer.invoke(IpcChannels.registrationOpen),
  exportReceipt: (payload: ReceiptPayload) => ipcRenderer.invoke(IpcChannels.receiptExport, payload)
}

contextBridge.exposeInMainWorld('api', api)
