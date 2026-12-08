import type { Block, SemesterCache } from './types'
import type { SolveResult } from '../services/solver'

export const IpcChannels = {
  appPing: 'app:ping',
  appVersion: 'app:version',
  authLogin: 'auth:login',
  authRestore: 'auth:restore',
  semesterGet: 'semester:get',
  semesterRefresh: 'semester:refresh',
  blockedGet: 'blocked:get',
  blockedSave: 'blocked:save',
  solveRun: 'solve:run',
  registrationOpen: 'registration:open',
  receiptExport: 'receipt:export',
  icsExport: 'ics:export',
  imageExport: 'image:export',
  settingsGet: 'settings:get',
  settingsSetRemember: 'settings:set-remember',
  dataClear: 'data:clear',
  authAuto: 'auth:auto'
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]

export interface LoginCredentials {
  studentId: string
  password: string
}

export interface LoginResult {
  ok: boolean
  message?: string
}

export interface SemesterView {
  cache: SemesterCache | null
  stale: boolean
}

export interface RefreshResult {
  ok: boolean
  view: SemesterView
  message?: string
}

export interface SolvePayload {
  courses: string[]
  blocked: Block[]
  exclude?: string[]
}

export interface SolveResponse {
  ok: boolean
  result?: SolveResult
  message?: string
}

export interface ReceiptAssignmentPayload {
  courseCode: string
  sectionId: string
  cohort?: string
  blocks: Block[]
  teacher?: string
}

export interface ReceiptPayload {
  format: 'csv' | 'text'
  assignments: ReceiptAssignmentPayload[]
}

export interface ExportResult {
  ok: boolean
  path?: string
  message?: string
}

export interface IcsPayload {
  assignments: ReceiptAssignmentPayload[]
  startDate?: string
}

export interface CaptureRect {
  x: number
  y: number
  width: number
  height: number
}

export interface SettingsView {
  rememberLogin: boolean
  keyringAvailable: boolean
}

export interface ClearResult {
  ok: boolean
  message?: string
}

export interface AppApi {
  ping: () => Promise<string>
  getVersion: () => Promise<string>
  login: (credentials: LoginCredentials) => Promise<LoginResult>
  restoreSession: () => Promise<boolean>
  getSemester: () => Promise<SemesterView>
  refreshSemester: () => Promise<RefreshResult>
  getBlocked: () => Promise<Block[]>
  saveBlocked: (cells: Block[]) => Promise<boolean>
  runSolver: (payload: SolvePayload) => Promise<SolveResponse>
  openRegistration: () => Promise<{ ok: boolean; message?: string }>
  exportReceipt: (payload: ReceiptPayload) => Promise<ExportResult>
  exportIcs: (payload: IcsPayload) => Promise<ExportResult>
  exportImage: (rect: CaptureRect) => Promise<ExportResult>
  getSettings: () => Promise<SettingsView>
  setRememberLogin: (enabled: boolean) => Promise<SettingsView>
  clearData: () => Promise<ClearResult>
  autoLogin: () => Promise<LoginResult>
}
