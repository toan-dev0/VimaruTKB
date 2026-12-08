export const IpcChannels = {
  appPing: 'app:ping',
  appVersion: 'app:version'
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]

export interface AppApi {
  ping: () => Promise<string>
  getVersion: () => Promise<string>
}
