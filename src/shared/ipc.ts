import type { Block, SemesterCache } from './types'

export const IpcChannels = {
  appPing: 'app:ping',
  appVersion: 'app:version',
  authLogin: 'auth:login',
  authRestore: 'auth:restore',
  semesterGet: 'semester:get',
  semesterRefresh: 'semester:refresh',
  blockedGet: 'blocked:get',
  blockedSave: 'blocked:save'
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

export interface AppApi {
  ping: () => Promise<string>
  getVersion: () => Promise<string>
  login: (credentials: LoginCredentials) => Promise<LoginResult>
  restoreSession: () => Promise<boolean>
  getSemester: () => Promise<SemesterView>
  refreshSemester: () => Promise<RefreshResult>
  getBlocked: () => Promise<Block[]>
  saveBlocked: (cells: Block[]) => Promise<boolean>
}
