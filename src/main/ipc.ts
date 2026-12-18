import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  screen,
  session as electronSession,
  type WebContents
} from 'electron'
import {
  IpcChannels,
  type LoginCredentials,
  type LoginResult,
  type RefreshResult,
  type SemesterView,
  type SolvePayload,
  type SolveResponse,
  type AlternativesPayload,
  type AlternativesResponse,
  type ReceiptPayload,
  type IcsPayload,
  type CaptureRect,
  type ExportResult,
  type SettingsView,
  type ClearResult,
  type AccountsListResult,
  type AddAccountResult,
  type EnsureAccountResult,
  type AccountBlockedPayload,
  type JointSolvePayload,
  type JointSolveResponse,
  type TeacherOptionsResult,
  type BootstrapResult,
  type LoginProgress,
  type RegisterResponse,
  type DonateStateView,
  type DonateRecordResult,
  type UpdateStatus
} from '@shared/ipc'
import { AutomationError, toAutomationError } from './automation/errors'
import {
  getAccountManager,
  getBlockedStore,
  getBrowserSession,
  getCurriculumCache,
  getLoginService,
  getSemesterService,
  getSessionStore,
  getSettingsService,
  getDonateStore,
  getDonateView,
  toDonateView
} from './context'
import { AUTOMATION_PARTITION } from './automation/electronDriver'
import { registerFixtureIpc } from './e2e'
import { sanitizeBlocked } from './store/blocked'
import { sanitizeTeacherPreferences } from '@shared/teacherPrefs'
import { checkForUpdates, getUpdateStatus, installUpdate } from './updater'
import type { Block, CourseStatus } from '@shared/types'
import { groupOf, SPORTS_GROUP } from '@shared/courseGroups'
import { sectionAlternatives, sectionVariants, solve } from '@services/solver'
import { buildReceipt, sanitizeReceiptBlocks, type ReceiptAssignment } from './export/receipt'
import { buildIcs } from './export/ics'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

function notifyAuthExpired(sender: WebContents): void {
  void getSessionStore()
    .clear()
    .catch(() => undefined)
  if (!sender.isDestroyed()) sender.send(IpcChannels.authExpired)
}

function notifyLoginProgress(sender: WebContents, progress: LoginProgress): void {
  if (!sender.isDestroyed()) sender.send(IpcChannels.authProgress, progress)
}

function describeError(error: unknown): string {
  if (error instanceof AutomationError) return error.message
  const automationError = toAutomationError(error)
  return automationError.message
}

function toAssignments(value: unknown): ReceiptAssignment[] {
  if (!Array.isArray(value)) return []
  const assignments: ReceiptAssignment[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as unknown as Record<string, unknown>
    if (typeof item.courseCode !== 'string' || typeof item.sectionId !== 'string') continue
    if (!/^[A-Za-z0-9._-]{2,20}$/.test(item.courseCode)) continue
    if (!/^[A-Z]\d{2,4}$/i.test(item.sectionId)) continue
    assignments.push({
      courseCode: item.courseCode,
      sectionId: item.sectionId,
      cohort: typeof item.cohort === 'string' ? item.cohort.slice(0, 10) : undefined,
      teacher: typeof item.teacher === 'string' ? item.teacher.slice(0, 80) : undefined,
      blocks: sanitizeReceiptBlocks(item.blocks)
    })
  }
  return assignments
}

function isLoginCredentials(value: unknown): value is LoginCredentials {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.studentId === 'string' && typeof candidate.password === 'string'
}

export function registerIpc(): void {
  if (process.env['VIMARU_TKB_E2E'] === '1' && !app.isPackaged) {
    registerFixtureIpc()
    return
  }
  ipcMain.handle(IpcChannels.appPing, () => 'pong')
  ipcMain.handle(IpcChannels.appVersion, () => app.getVersion())

  ipcMain.handle(
    IpcChannels.authLogin,
    async (event, credentials: unknown): Promise<LoginResult> => {
      if (!isLoginCredentials(credentials)) {
        return { ok: false, message: 'Dữ liệu đăng nhập không hợp lệ.' }
      }
      try {
        await getLoginService().login(credentials, (progress) =>
          notifyLoginProgress(event.sender, progress)
        )
        try {
          await getSettingsService().rememberCredentials(credentials)
        } catch {
          // Không lưu được keyring thì vẫn giữ phiên đăng nhập.
        }
        try {
          await getAccountManager().registerCurrent(credentials.studentId)
        } catch {
          // Không đăng ký được vào nhóm thì vẫn giữ đăng nhập chính.
        }
        return { ok: true }
      } catch (error) {
        return { ok: false, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(IpcChannels.authRestore, async (): Promise<boolean> => {
    try {
      const restored = await getLoginService().restoreSession()
      if (restored)
        await getBrowserSession()
          .show()
          .catch(() => undefined)
      return restored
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

  ipcMain.handle(IpcChannels.semesterRefresh, async (event): Promise<RefreshResult> => {
    try {
      const view = await getSemesterService().refresh()
      return { ok: true, view }
    } catch (error) {
      if (error instanceof AutomationError && error.code === 'session') {
        notifyAuthExpired(event.sender)
      }
      let view: SemesterView = { cache: null, stale: false }
      try {
        view = await getSemesterService().getCached()
      } catch {
        // giữ dữ liệu cũ nếu có; nếu không, trả rỗng
      }
      return { ok: false, view, message: describeError(error) }
    }
  })

  ipcMain.handle(IpcChannels.solveRun, async (event, payload: unknown): Promise<SolveResponse> => {
    if (!payload || typeof payload !== 'object') {
      return { ok: false, message: 'Dữ liệu yêu cầu không hợp lệ.' }
    }
    const candidate = payload as Partial<SolvePayload>
    if (!Array.isArray(candidate.courses) || candidate.courses.some((c) => typeof c !== 'string')) {
      return { ok: false, message: 'Danh sách môn học không hợp lệ.' }
    }
    const courses = [...new Set(candidate.courses)]
    const blocked = sanitizeBlocked(candidate.blocked)
    const exclude = Array.isArray(candidate.exclude)
      ? candidate.exclude.filter((item): item is string => typeof item === 'string')
      : []
    const excludeLayoutKeys = Array.isArray(candidate.excludeLayoutKeys)
      ? candidate.excludeLayoutKeys.filter((item): item is string => typeof item === 'string')
      : []

    try {
      const cache = await getCurriculumCache().load()
      if (!cache) return { ok: false, message: 'Chưa có dữ liệu học kỳ.' }
      const sections = await getAccountManager().loadSectionsForCurrent(courses)
      const allCourses = cache.semesters.flatMap((semester) => semester.courses)
      const status: Record<string, CourseStatus> = {}
      const byCode = new Map(allCourses.map((course) => [course.code, course]))
      const sportCourses = allCourses
        .filter((course) => groupOf(course) === SPORTS_GROUP)
        .map((course) => course.code)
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
        sportCourses,
        exclude,
        excludeLayoutKeys,
        distinctLayouts: candidate.distinctLayouts === true,
        maxSolutions: candidate.distinctLayouts === true ? 5000 : undefined,
        timeLimitMs: candidate.distinctLayouts === true ? 2500 : undefined,
        teacherPreferences: sanitizeTeacherPreferences(
          candidate.teacherPreferences,
          new Set(courses)
        ),
        exclusiveGroups: [...groups.values()]
      })
      return { ok: true, result }
    } catch (error) {
      if (error instanceof AutomationError && error.code === 'session') {
        notifyAuthExpired(event.sender)
      }
      return { ok: false, message: describeError(error) }
    }
  })

  ipcMain.handle(
    IpcChannels.registrationOpen,
    async (_event, accountId: unknown): Promise<{ ok: boolean; message?: string }> => {
      return getAccountManager().openRegistration(
        typeof accountId === 'string' ? accountId : undefined
      )
    }
  )

  ipcMain.handle(
    IpcChannels.registrationAuto,
    async (_event, payload: unknown): Promise<RegisterResponse> => {
      const candidate =
        payload && typeof payload === 'object'
          ? (payload as { accountId?: unknown; targets?: unknown })
          : {}
      return getAccountManager().autoRegister(
        typeof candidate.accountId === 'string' ? candidate.accountId : undefined,
        candidate.targets
      )
    }
  )

  ipcMain.handle(
    IpcChannels.receiptExport,
    async (_event, payload: unknown): Promise<ExportResult> => {
      if (!payload || typeof payload !== 'object') {
        return { ok: false, message: 'Dữ liệu phiếu không hợp lệ.' }
      }
      const candidate = payload as Partial<ReceiptPayload>
      if (candidate.format !== 'csv' && candidate.format !== 'text') {
        return { ok: false, message: 'Định dạng phiếu không hợp lệ.' }
      }
      if (!Array.isArray(candidate.assignments)) {
        return { ok: false, message: 'Danh sách lớp không hợp lệ.' }
      }

      const assignments = toAssignments(candidate.assignments)
      if (assignments.length === 0) {
        return { ok: false, message: 'Không có lớp nào để xuất phiếu.' }
      }

      const cache = await getCurriculumCache().load()
      const names: Record<string, string> = {}
      if (cache) {
        for (const semester of cache.semesters) {
          for (const course of semester.courses) names[course.code] = course.name
        }
      }
      const content = buildReceipt(assignments, candidate.format, names)
      const extension = candidate.format === 'csv' ? 'csv' : 'txt'
      const saved = await dialog.showSaveDialog({
        defaultPath: join(app.getPath('downloads'), `phieu-goi-y-dang-ky.${extension}`),
        filters: [
          {
            name: candidate.format === 'csv' ? 'CSV' : 'Văn bản',
            extensions: [extension]
          }
        ]
      })
      if (saved.canceled || !saved.filePath) {
        return { ok: false, message: 'Đã huỷ lưu phiếu.' }
      }
      await writeFile(saved.filePath, content, 'utf8')
      return { ok: true, path: saved.filePath }
    }
  )

  ipcMain.handle(IpcChannels.icsExport, async (_event, payload: unknown): Promise<ExportResult> => {
    if (!payload || typeof payload !== 'object') {
      return { ok: false, message: 'Dữ liệu thời khóa biểu không hợp lệ.' }
    }
    const candidate = payload as Partial<IcsPayload>
    const assignments = toAssignments(candidate.assignments)
    if (assignments.length === 0) {
      return { ok: false, message: 'Không có lớp nào để xuất .ics.' }
    }
    const content = buildIcs(assignments, {
      startDate: typeof candidate.startDate === 'string' ? candidate.startDate : undefined
    })
    const saved = await dialog.showSaveDialog({
      defaultPath: join(app.getPath('downloads'), 'thoi-khoa-bieu.ics'),
      filters: [{ name: 'iCalendar', extensions: ['ics'] }]
    })
    if (saved.canceled || !saved.filePath) return { ok: false, message: 'Đã huỷ lưu .ics.' }
    await writeFile(saved.filePath, content, 'utf8')
    return { ok: true, path: saved.filePath }
  })

  ipcMain.handle(IpcChannels.imageExport, async (event, rect: unknown): Promise<ExportResult> => {
    if (!rect || typeof rect !== 'object') {
      return { ok: false, message: 'Vùng xuất ảnh không hợp lệ.' }
    }
    const area = rect as Partial<CaptureRect>
    const values = [area.x, area.y, area.width, area.height]
    if (values.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
      return { ok: false, message: 'Vùng xuất ảnh không hợp lệ.' }
    }
    const capture = {
      x: Math.max(0, Math.floor(area.x as number)),
      y: Math.max(0, Math.floor(area.y as number)),
      width: Math.min(20000, Math.ceil(area.width as number)),
      height: Math.min(20000, Math.ceil(area.height as number))
    }
    if (capture.width < 1 || capture.height < 1) {
      return { ok: false, message: 'Vùng xuất ảnh quá nhỏ.' }
    }
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return { ok: false, message: 'Không xác định được cửa sổ ứng dụng.' }

    let png: Buffer | null = null
    const scrollX = Number.isFinite(area.scrollX) ? Number(area.scrollX) : 0
    const scrollY = Number.isFinite(area.scrollY) ? Number(area.scrollY) : 0
    try {
      const dbg = win.webContents.debugger
      const alreadyAttached = dbg.isAttached()
      if (!alreadyAttached) dbg.attach('1.3')
      try {
        const scaleFactor = screen.getDisplayMatching(win.getBounds()).scaleFactor || 1
        const shot = (await dbg.sendCommand('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: true,
          fromSurface: true,
          clip: {
            x: capture.x + scrollX,
            y: capture.y + scrollY,
            width: capture.width,
            height: capture.height,
            scale: Math.min(2, Math.max(1, scaleFactor))
          }
        })) as { data?: string }
        if (shot.data) png = Buffer.from(shot.data, 'base64')
      } finally {
        if (!alreadyAttached) dbg.detach()
      }
    } catch {
      png = null
    }

    if (!png || png.length === 0) {
      const image = await win.webContents.capturePage(capture)
      png = image.toPNG()
    }
    if (!png || png.length === 0) {
      return { ok: false, message: 'Không chụp được thời khóa biểu và bảng chi tiết.' }
    }
    const saved = await dialog.showSaveDialog({
      defaultPath: join(app.getPath('downloads'), 'thoi-khoa-bieu.png'),
      filters: [{ name: 'Ảnh PNG', extensions: ['png'] }]
    })
    if (saved.canceled || !saved.filePath) return { ok: false, message: 'Đã huỷ lưu ảnh.' }
    await writeFile(saved.filePath, png)
    return { ok: true, path: saved.filePath }
  })

  ipcMain.handle(IpcChannels.settingsGet, async (): Promise<SettingsView> => {
    return getSettingsService().get()
  })

  ipcMain.handle(
    IpcChannels.settingsSetRemember,
    async (_event, enabled: unknown): Promise<SettingsView> => {
      if (typeof enabled !== 'boolean') return getSettingsService().get()
      return getSettingsService().setRememberLogin(enabled)
    }
  )

  ipcMain.handle(IpcChannels.dataClear, async (): Promise<ClearResult> => {
    try {
      await getSettingsService().clearAll()
      await getAccountManager().closeAll()
      await electronSession.fromPartition(AUTOMATION_PARTITION).clearStorageData()
      return { ok: true }
    } catch {
      return { ok: false, message: 'Không xoá được dữ liệu cục bộ.' }
    }
  })

  ipcMain.handle(IpcChannels.authAuto, async (event): Promise<LoginResult> => {
    try {
      const remembered = await getSettingsService().getRemembered()
      if (!remembered) return { ok: false }
      await getLoginService().login(remembered, (progress) =>
        notifyLoginProgress(event.sender, progress)
      )
      try {
        await getAccountManager().registerCurrent(remembered.studentId)
      } catch {
        // Bỏ qua lỗi đăng ký nhóm.
      }
      return { ok: true }
    } catch (error) {
      return { ok: false, message: describeError(error) }
    }
  })

  ipcMain.handle(IpcChannels.authSwitch, async (): Promise<{ ok: boolean; message?: string }> => {
    try {
      await getAccountManager().logoutCurrent()
      await getAccountManager().closeAll()
      await getSessionStore().clear()
      await getSettingsService().forgetCredentials()
      await electronSession
        .fromPartition(AUTOMATION_PARTITION)
        .clearStorageData({ storages: ['cookies'] })
      return { ok: true }
    } catch {
      return { ok: false, message: 'Không đăng xuất được tài khoản hiện tại.' }
    }
  })

  ipcMain.handle(IpcChannels.accountsList, async (): Promise<AccountsListResult> => {
    return getAccountManager().list()
  })

  ipcMain.handle(
    IpcChannels.accountsAdd,
    async (event, credentials: unknown): Promise<AddAccountResult> => {
      if (!isLoginCredentials(credentials)) {
        return { ok: false, message: 'Dữ liệu đăng nhập không hợp lệ.' }
      }
      try {
        return await getAccountManager().addAccount(credentials, (progress) =>
          notifyLoginProgress(event.sender, progress)
        )
      } catch (error) {
        return { ok: false, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(
    IpcChannels.accountsPrefetchRemaining,
    async (_event, accountId: unknown): Promise<BootstrapResult> => {
      if (typeof accountId !== 'string') {
        return { ok: false, message: 'Mã tài khoản không hợp lệ.' }
      }
      return getAccountManager().prefetchAccountRemaining(accountId)
    }
  )

  ipcMain.handle(
    IpcChannels.accountsRemove,
    async (_event, accountId: unknown): Promise<boolean> => {
      return typeof accountId === 'string' ? getAccountManager().removeAccount(accountId) : false
    }
  )

  ipcMain.handle(
    IpcChannels.accountsEnsure,
    async (_event, accountId: unknown): Promise<EnsureAccountResult> => {
      if (typeof accountId !== 'string') {
        return { ok: false, message: 'Mã tài khoản không hợp lệ.' }
      }
      return getAccountManager().ensureAccount(accountId)
    }
  )

  ipcMain.handle(
    IpcChannels.accountBlockedGet,
    async (_event, accountId: unknown): Promise<Block[]> => {
      if (typeof accountId !== 'string') return []
      try {
        return await getAccountManager().getBlocked(accountId)
      } catch {
        return []
      }
    }
  )

  ipcMain.handle(
    IpcChannels.accountBlockedSave,
    async (_event, payload: unknown): Promise<boolean> => {
      if (!payload || typeof payload !== 'object') return false
      const candidate = payload as Partial<AccountBlockedPayload>
      if (typeof candidate.accountId !== 'string') return false
      try {
        return await getAccountManager().saveBlocked(candidate.accountId, candidate.cells)
      } catch {
        return false
      }
    }
  )

  ipcMain.handle(
    IpcChannels.jointSolve,
    async (_event, payload: unknown): Promise<JointSolveResponse> => {
      if (!payload || typeof payload !== 'object') {
        return { ok: false, message: 'Dữ liệu xếp lịch chung không hợp lệ.' }
      }
      const candidate = payload as Partial<JointSolvePayload>
      if (!Array.isArray(candidate.users)) {
        return { ok: false, message: 'Danh sách tài khoản không hợp lệ.' }
      }
      try {
        return await getAccountManager().solveJoint(candidate as JointSolvePayload)
      } catch (error) {
        return { ok: false, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(
    IpcChannels.teacherOptionsGet,
    async (event, courses: unknown): Promise<TeacherOptionsResult> => {
      if (!Array.isArray(courses)) {
        return { ok: false, options: {}, message: 'Danh sách môn học không hợp lệ.' }
      }
      try {
        const result = await getAccountManager().teacherOptions('current', courses)
        if (!result.ok && result.sessionExpired) notifyAuthExpired(event.sender)
        return result
      } catch (error) {
        return { ok: false, options: {}, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(
    IpcChannels.accountTeacherOptionsGet,
    async (event, payload: unknown): Promise<TeacherOptionsResult> => {
      if (!payload || typeof payload !== 'object') {
        return { ok: false, options: {}, message: 'Dữ liệu không hợp lệ.' }
      }
      const candidate = payload as { accountId?: unknown; courses?: unknown }
      if (typeof candidate.accountId !== 'string' || !Array.isArray(candidate.courses)) {
        return { ok: false, options: {}, message: 'Dữ liệu không hợp lệ.' }
      }
      try {
        const result = await getAccountManager().teacherOptions(
          candidate.accountId,
          candidate.courses
        )
        if (!result.ok && result.sessionExpired && candidate.accountId === 'current') {
          notifyAuthExpired(event.sender)
        }
        return result
      } catch (error) {
        return { ok: false, options: {}, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(
    IpcChannels.dataBootstrap,
    async (event, options: unknown): Promise<BootstrapResult> => {
      const refresh = Boolean(
        options &&
        typeof options === 'object' &&
        (options as { refresh?: unknown }).refresh === true
      )
      const remaining = Boolean(
        options &&
        typeof options === 'object' &&
        (options as { remaining?: unknown }).remaining === true
      )
      try {
        const result = remaining
          ? await getAccountManager().prefetchRemaining()
          : await getAccountManager().bootstrapCurrent(refresh)
        if (!result.ok && result.sessionExpired && !remaining) notifyAuthExpired(event.sender)
        return result
      } catch (error) {
        return { ok: false, message: describeError(error) }
      }
    }
  )

  ipcMain.handle(IpcChannels.donateGet, async (): Promise<DonateStateView> => {
    return getDonateView()
  })

  ipcMain.handle(IpcChannels.donateRecord, async (): Promise<DonateRecordResult> => {
    const result = await getDonateStore().recordGeneration()
    return { shouldNotify: result.shouldNotify, state: toDonateView(result.state) }
  })

  ipcMain.handle(IpcChannels.donateDismiss, async (): Promise<DonateStateView> => {
    return toDonateView(await getDonateStore().dismiss())
  })

  ipcMain.handle(IpcChannels.updateGet, async (): Promise<UpdateStatus> => getUpdateStatus())
  ipcMain.handle(IpcChannels.updateCheck, async (): Promise<UpdateStatus> => checkForUpdates())
  ipcMain.handle(IpcChannels.updateInstall, async (): Promise<void> => {
    installUpdate()
  })

  ipcMain.handle(
    IpcChannels.solveAlternatives,
    async (_event, payload: unknown): Promise<AlternativesResponse> => {
      if (!payload || typeof payload !== 'object') {
        return { ok: false, options: {}, message: 'Dữ liệu không hợp lệ.' }
      }
      const candidate = payload as Partial<AlternativesPayload>
      if (
        !Array.isArray(candidate.courses) ||
        !Array.isArray(candidate.assignments) ||
        candidate.courses.some((code) => typeof code !== 'string')
      ) {
        return { ok: false, options: {}, message: 'Dữ liệu lớp không hợp lệ.' }
      }

      try {
        const courses = [...new Set(candidate.courses)].filter((code) =>
          /^[A-Za-z0-9._-]{2,20}$/.test(code)
        )
        const cache = await getCurriculumCache().load()
        if (!cache) return { ok: false, options: {}, message: 'Chưa có dữ liệu học kỳ.' }
        const allCourses = cache.semesters.flatMap((semester) => semester.courses)
        const status: Record<string, CourseStatus> = {}
        const sportCourses: string[] = []
        for (const course of allCourses) {
          status[course.code] = course.status
          if (groupOf(course) === SPORTS_GROUP) sportCourses.push(course.code)
        }
        const sections = await getAccountManager().loadSectionsForCurrent(courses)
        const chosen = candidate.assignments.map((ref) => {
          if (
            !ref ||
            typeof ref.courseCode !== 'string' ||
            typeof ref.sectionId !== 'string' ||
            !/^[A-Z]\d{2,4}$/i.test(ref.sectionId)
          ) {
            throw new AutomationError('structure', 'Lớp đã chọn không hợp lệ.')
          }
          const section = (sections[ref.courseCode] ?? []).find((item) => item.id === ref.sectionId)
          if (!section) {
            throw new AutomationError('structure', 'Không tìm thấy lớp đã chọn.')
          }
          const cohort = typeof ref.cohort === 'string' ? ref.cohort : undefined
          const variant = sectionVariants(section).find(
            (item) => item.sectionId === ref.sectionId && item.cohort === cohort
          )
          if (!variant) {
            throw new AutomationError('structure', 'Không tìm thấy biến thể lớp đã chọn.')
          }
          return {
            courseCode: ref.courseCode,
            sectionId: ref.sectionId,
            cohort,
            section,
            blocks: variant.blocks
          }
        })

        const options = sectionAlternatives(
          {
            courses,
            sections,
            blocked: sanitizeBlocked(candidate.blocked),
            status,
            sportCourses: [...new Set(sportCourses)],
            teacherPreferences: sanitizeTeacherPreferences(
              candidate.teacherPreferences,
              new Set(courses)
            )
          },
          chosen
        )
        return { ok: true, options }
      } catch (error) {
        return { ok: false, options: {}, message: describeError(error) }
      }
    }
  )
}
