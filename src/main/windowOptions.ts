import type { WebPreferences } from 'electron'

/**
 * Cấu hình bảo mật renderer (QĐ-04):
 * - contextIsolation = true, nodeIntegration = false
 * - renderer không truy cập Node trực tiếp, chỉ qua IPC đã khai báo trong preload.
 */
export const SECURE_WEB_PREFERENCES = {
  contextIsolation: true,
  nodeIntegration: false,
  nodeIntegrationInWorker: false,
  sandbox: false,
  webSecurity: true
} as const

export function buildWebPreferences(preloadPath: string): WebPreferences {
  return { ...SECURE_WEB_PREFERENCES, preload: preloadPath }
}
