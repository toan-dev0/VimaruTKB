import { app, ipcMain } from 'electron'
import {
  IpcChannels,
  type LoginCredentials,
  type LoginResult,
  type RefreshResult,
  type SemesterView,
  type SolvePayload,
  type SolveResponse
} from '@shared/ipc'
import { AutomationError, toAutomationError } from './automation/errors'
import {
  getBlockedStore,
  getCurriculumCache,
  getLoginService,
  getSectionsService,
  getSemesterService
} from './context'
import { sanitizeBlocked } from './store/blocked'
import type { Block, CourseStatus } from '@shared/types'
import { groupOf } from '@shared/courseGroups'
import { solve } from '@services/solver'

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

  ipcMain.handle(IpcChannels.solveRun, async (_event, payload: unknown): Promise<SolveResponse> => {
    if (!payload || typeof payload !== 'object') {
      return { ok: false, message: 'Dữ liệu yêu cầu không hợp lệ.' }
    }
    const candidate = payload as Partial<SolvePayload>
    if (!Array.isArray(candidate.courses) || candidate.courses.some((c) => typeof c !== 'string')) {
      return { ok: false, message: 'Danh sách môn không hợp lệ.' }
    }
    const courses = [...new Set(candidate.courses)]
    const blocked = sanitizeBlocked(candidate.blocked)
    const exclude = Array.isArray(candidate.exclude)
      ? candidate.exclude.filter((item): item is string => typeof item === 'string')
      : []

    try {
      const cache = await getCurriculumCache().load()
      if (!cache) return { ok: false, message: 'Chưa có dữ liệu kỳ học.' }
      const sections = await getSectionsService().loadForCourses(courses)
      const allCourses = cache.semesters.flatMap((semester) => semester.courses)
      const status: Record<string, CourseStatus> = {}
      const byCode = new Map(allCourses.map((course) => [course.code, course]))
      for (const course of allCourses) status[course.code] = course.status

      const groups = new Map<string, string[]>()
      for (const code of courses) {
        const course = byCode.get(code)
        if (!course) continue
        const group = groupOf(course)
        if (!group) continue
        const list = groups.get(group) ?? []
        list.push(code)
        groups.set(group, list)
      }

      const result = solve({
        courses,
        sections,
        blocked,
        status,
        exclude,
        exclusiveGroups: [...groups.values()]
      })
      return { ok: true, result }
    } catch (error) {
      return { ok: false, message: describeError(error) }
    }
  })

}
