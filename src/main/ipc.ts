import { app, ipcMain } from 'electron'
import {
  IpcChannels,
  type LoginCredentials,
  type LoginResult,
  type RefreshResult,
  type SemesterView
} from '@shared/ipc'
import { AutomationError, toAutomationError } from './automation/errors'
import { getBlockedStore, getCurriculumCache, getLoginService, getSemesterService } from './context'
import { sanitizeBlocked } from './store/blocked'
import type { Block } from '@shared/types'

function describeError(error: unknown): string {
  if (error instanceof AutomationError) return error.message
  const automationError = toAutomationError(error)
  return automationError.message
}

function isLoginCredentials(value: unknown): value is LoginCredentials {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.studentId === 'string' && typeof candidate.password === 'string'
}

export function registerIpc(): void {
  ipcMain.handle(IpcChannels.appPing, () => 'pong')
  ipcMain.handle(IpcChannels.appVersion, () => app.getVersion())

  ipcMain.handle(
    IpcChannels.authLogin,
    async (_event, credentials: unknown): Promise<LoginResult> => {
      if (!isLoginCredentials(credentials)) {
        return { ok: false, message: 'Dữ liệu đăng nhập không hợp lệ.' }
      }
      try {
        await getLoginService().login(credentials)
        return { ok: true }
      } catch (error) {
        return { ok: false, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(IpcChannels.authRestore, async (): Promise<boolean> => {
    try {
      return await getLoginService().restoreSession()
    } catch {
      return false
    }
  })

  ipcMain.handle(IpcChannels.semesterGet, async (): Promise<SemesterView> => {
    try {
      return await getSemesterService().getCached()
    } catch {
      return { cache: null, stale: false }
    }
  })

  async function currentRegId(): Promise<string | null> {
    try {
      const cache = await getCurriculumCache().load()
      return cache?.regId ?? null
    } catch {
      return null
    }
  }

  ipcMain.handle(IpcChannels.blockedGet, async (): Promise<Block[]> => {
    const regId = await currentRegId()
    if (!regId) return []
    return sanitizeBlocked(await getBlockedStore().load(regId))
  })

  ipcMain.handle(IpcChannels.blockedSave, async (_event, cells: unknown): Promise<boolean> => {
    const regId = await currentRegId()
    if (!regId) return false
    await getBlockedStore().save(regId, sanitizeBlocked(cells))
    return true
  })

  ipcMain.handle(IpcChannels.semesterRefresh, async (): Promise<RefreshResult> => {
    try {
      const view = await getSemesterService().refresh()
      return { ok: true, view }
    } catch (error) {
      let view: SemesterView = { cache: null, stale: false }
      try {
        view = await getSemesterService().getCached()
      } catch {
        // giữ dữ liệu cũ nếu có; nếu không, trả rỗng
      }
      return { ok: false, view, message: describeError(error) }
    }
  })
}
