export const IpcChannels = {
  appPing: 'app:ping',
  appVersion: 'app:version',
  authLogin: 'auth:login',
  authRestore: 'auth:restore'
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

export interface AppApi {
  ping: () => Promise<string>
  getVersion: () => Promise<string>
  login: (credentials: LoginCredentials) => Promise<LoginResult>
  restoreSession: () => Promise<boolean>
}
