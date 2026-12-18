import { contextBridge, ipcRenderer } from 'electron'
import {
  IpcChannels,
  type AppApi,
  type LoginCredentials,
  type LoginResult,
  type SolvePayload,
  type AlternativesPayload,
  type ReceiptPayload,
  type IcsPayload,
  type CaptureRect,
  type AccountBlockedPayload,
  type JointSolvePayload,
  type LoginProgress,
  type RegisterTarget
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
  getSectionAlternatives: (payload: AlternativesPayload) =>
    ipcRenderer.invoke(IpcChannels.solveAlternatives, payload),
  openRegistration: (accountId?: string) =>
    ipcRenderer.invoke(IpcChannels.registrationOpen, accountId),
  autoRegister: (accountId: string | undefined, targets: RegisterTarget[]) =>
    ipcRenderer.invoke(IpcChannels.registrationAuto, { accountId, targets }),
  exportReceipt: (payload: ReceiptPayload) =>
    ipcRenderer.invoke(IpcChannels.receiptExport, payload),
  exportIcs: (payload: IcsPayload) => ipcRenderer.invoke(IpcChannels.icsExport, payload),
  exportImage: (rect: CaptureRect) => ipcRenderer.invoke(IpcChannels.imageExport, rect),
  getSettings: () => ipcRenderer.invoke(IpcChannels.settingsGet),
  setRememberLogin: (enabled: boolean) =>
    ipcRenderer.invoke(IpcChannels.settingsSetRemember, enabled),
  clearData: () => ipcRenderer.invoke(IpcChannels.dataClear),
  autoLogin: () => ipcRenderer.invoke(IpcChannels.authAuto),
  switchAccount: () => ipcRenderer.invoke(IpcChannels.authSwitch),
  listAccounts: () => ipcRenderer.invoke(IpcChannels.accountsList),
  addAccount: (credentials: LoginCredentials) =>
    ipcRenderer.invoke(IpcChannels.accountsAdd, credentials),
  prefetchAccountRemaining: (accountId: string) =>
    ipcRenderer.invoke(IpcChannels.accountsPrefetchRemaining, accountId),
  removeAccount: (accountId: string) => ipcRenderer.invoke(IpcChannels.accountsRemove, accountId),
  ensureAccount: (accountId: string) => ipcRenderer.invoke(IpcChannels.accountsEnsure, accountId),
  getAccountBlocked: (accountId: string) =>
    ipcRenderer.invoke(IpcChannels.accountBlockedGet, accountId),
  saveAccountBlocked: (payload: AccountBlockedPayload) =>
    ipcRenderer.invoke(IpcChannels.accountBlockedSave, payload),
  solveJoint: (payload: JointSolvePayload) => ipcRenderer.invoke(IpcChannels.jointSolve, payload),
  getTeacherOptions: (courses: string[]) =>
    ipcRenderer.invoke(IpcChannels.teacherOptionsGet, courses),
  getAccountTeacherOptions: (accountId: string, courses: string[]) =>
    ipcRenderer.invoke(IpcChannels.accountTeacherOptionsGet, { accountId, courses }),
  bootstrapData: (options?: { refresh?: boolean; remaining?: boolean }) =>
    ipcRenderer.invoke(IpcChannels.dataBootstrap, options ?? {}),
  onAuthExpired: (callback: () => void) => {
    const listener = (): void => callback()
    ipcRenderer.on(IpcChannels.authExpired, listener)
    return () => {
      ipcRenderer.removeListener(IpcChannels.authExpired, listener)
    }
  },
  onLoginProgress: (callback: (progress: LoginProgress) => void) => {
    const listener = (_event: unknown, progress: LoginProgress): void => callback(progress)
    ipcRenderer.on(IpcChannels.authProgress, listener)
    return () => {
      ipcRenderer.removeListener(IpcChannels.authProgress, listener)
    }
  },
  getDonateState: () => ipcRenderer.invoke(IpcChannels.donateGet),
  recordDonationGeneration: () => ipcRenderer.invoke(IpcChannels.donateRecord),
  dismissDonationNotices: () => ipcRenderer.invoke(IpcChannels.donateDismiss),
  onUpdateStatus: (callback) => {
    const listener = (_event: unknown, status: Parameters<typeof callback>[0]): void =>
      callback(status)
    ipcRenderer.on(IpcChannels.updateStatus, listener)
    return () => {
      ipcRenderer.removeListener(IpcChannels.updateStatus, listener)
    }
  },
  getUpdateStatus: () => ipcRenderer.invoke(IpcChannels.updateGet),
  checkForUpdates: () => ipcRenderer.invoke(IpcChannels.updateCheck),
  installUpdate: () => ipcRenderer.invoke(IpcChannels.updateInstall)
}

contextBridge.exposeInMainWorld('api', api)
