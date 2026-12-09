import { ipcMain } from 'electron'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { writeFile } from 'node:fs/promises'
import { IpcChannels, type SolvePayload, type ReceiptPayload, type IcsPayload } from '@shared/ipc'
import type { Block, CourseStatus, Section, SemesterCache } from '@shared/types'
import { groupOf, SPORTS_GROUP } from '@shared/courseGroups'
import { solve } from '@services/solver'
import { parseCurriculum } from './vimaru/curriculum'
import { parseSections } from './vimaru/sections'
import { buildReceipt, sanitizeReceiptBlocks, type ReceiptAssignment } from './export/receipt'
import { buildIcs } from './export/ics'
import { sanitizeBlocked } from './store/blocked'
import { sanitizeTeacherPreferences } from '@shared/teacherPrefs'
import { solveJoint } from '@services/joint'
import type { AccountInfo, JointSolvePayload } from '@shared/ipc'

/**
 * Lớp IPC giả lập CHỈ dùng cho kiểm thử E2E (VIMARU_TKB_E2E=1).
 * Dùng fixture đã làm sạch, không gọi mạng thật, không có thao tác ghi.
 */
export function registerFixtureIpc(): void {
  const fixtureDir =
    process.env['VIMARU_TKB_FIXTURE_DIR'] ?? join(process.cwd(), 'tests', 'fixtures')

  const curriculum = parseCurriculum(readFileSync(join(fixtureDir, 'curriculum-real.html'), 'utf8'))
  const sections: Record<string, Section[]> = {
    '17209': parseSections(readFileSync(join(fixtureDir, 'sections.html'), 'utf8'), '17209'),
    '27101': parseSections(readFileSync(join(fixtureDir, 'sections-sport.html'), 'utf8'), '27101')
  }
  const cache: SemesterCache = {
    regId: 'abc123',
    coursesUrl: 'https://dktt.vimaru.edu.vn/registration/abc123/courses',
    fetchedAt: new Date().toISOString(),
    semesters: curriculum.semesters,
    sections
  }
  let blocked: Block[] = []

  function toReceipt(payload: ReceiptPayload): ReceiptAssignment[] {
    return (payload.assignments ?? []).map((assignment) => ({
      courseCode: String(assignment.courseCode),
      sectionId: String(assignment.sectionId),
      cohort: assignment.cohort,
      teacher: assignment.teacher,
      blocks: sanitizeReceiptBlocks(assignment.blocks)
    }))
  }

  ipcMain.handle(IpcChannels.appPing, () => 'pong')
  ipcMain.handle(IpcChannels.appVersion, () => '0.0.0-e2e')
  ipcMain.handle(IpcChannels.authLogin, async () => ({ ok: true }))
  ipcMain.handle(IpcChannels.authRestore, async () => true)
  ipcMain.handle(IpcChannels.authAuto, async () => ({ ok: true }))
  ipcMain.handle(IpcChannels.authSwitch, async () => ({ ok: true }))
  ipcMain.handle(IpcChannels.semesterGet, async () => ({ cache, stale: false }))
  ipcMain.handle(IpcChannels.semesterRefresh, async () => ({
    ok: true,
    view: { cache, stale: false }
  }))
  ipcMain.handle(IpcChannels.blockedGet, async () => blocked)
  ipcMain.handle(IpcChannels.blockedSave, async (_event, cells: unknown) => {
    blocked = sanitizeBlocked(cells)
    return true
  })
  ipcMain.handle(IpcChannels.registrationOpen, async () => ({ ok: true }))
  ipcMain.handle(IpcChannels.receiptExport, async (_event, payload: ReceiptPayload) => {
    const names: Record<string, string> = {}
    for (const semester of cache.semesters) {
      for (const course of semester.courses) names[course.code] = course.name
    }
    const content = buildReceipt(toReceipt(payload), payload.format, names)
    const path = join(tmpdir(), `vimaru-e2e-phieu.${payload.format === 'csv' ? 'csv' : 'txt'}`)
    await writeFile(path, content, 'utf8')
    return { ok: true, path }
  })
  ipcMain.handle(IpcChannels.icsExport, async (_event, payload: IcsPayload) => {
    const content = buildIcs(toReceipt({ format: 'text', assignments: payload.assignments }))
    const path = join(tmpdir(), 'vimaru-e2e-tkb.ics')
    await writeFile(path, content, 'utf8')
    return { ok: true, path }
  })
  ipcMain.handle(IpcChannels.imageExport, async () => ({
    ok: true,
    path: join(tmpdir(), 'vimaru-e2e-tkb.png')
  }))
  ipcMain.handle(IpcChannels.settingsGet, async () => ({
    rememberLogin: false,
    keyringAvailable: true
  }))
  ipcMain.handle(IpcChannels.settingsSetRemember, async (_event, enabled: boolean) => ({
    rememberLogin: Boolean(enabled),
    keyringAvailable: true
  }))
  ipcMain.handle(IpcChannels.dataClear, async () => {
    blocked = []
    return { ok: true }
  })
  ipcMain.handle(IpcChannels.solveRun, async (_event, payload: SolvePayload) => {
    const allCourses = cache.semesters.flatMap((semester) => semester.courses)
    const status: Record<string, CourseStatus> = {}
    const byCode = new Map(allCourses.map((course) => [course.code, course]))
    const sportCourses = allCourses
      .filter((course) => groupOf(course) === SPORTS_GROUP)
      .map((course) => course.code)
    for (const course of allCourses) status[course.code] = course.status
    const groups = new Map<string, string[]>()
    for (const code of payload.courses) {
      const course = byCode.get(code)
      if (!course) continue
      const group = groupOf(course)
      if (!group) continue
      const list = groups.get(group) ?? []
      list.push(code)
      groups.set(group, list)
    }
    const selectedSections: Record<string, Section[]> = {}
    for (const code of payload.courses) selectedSections[code] = cache.sections[code] ?? []
    const result = solve({
      courses: payload.courses,
      sections: selectedSections,
      blocked: sanitizeBlocked(payload.blocked),
      status,
      sportCourses: [...new Set(sportCourses)],
      exclude: payload.exclude ?? [],
      excludeLayoutKeys: payload.excludeLayoutKeys ?? [],
      distinctLayouts: payload.distinctLayouts === true,
      maxSolutions: payload.distinctLayouts === true ? 5000 : undefined,
      timeLimitMs: payload.distinctLayouts === true ? 2500 : undefined,
      teacherPreferences: sanitizeTeacherPreferences(
        payload.teacherPreferences,
        new Set(payload.courses)
      ),
      exclusiveGroups: [...groups.values()]
    })
    return { ok: true, result }
  })

  const fixtureAccounts: AccountInfo[] = [
    {
      id: 'current',
      studentId: 'SV001',
      name: 'Sinh viên A',
      current: true,
      regId: cache.regId,
      semesters: cache.semesters
    },
    {
      id: 'acct-b',
      studentId: 'SV002',
      name: 'Sinh viên B',
      current: false,
      regId: cache.regId,
      semesters: cache.semesters
    }
  ]
  const fixtureBlocked: Record<string, Block[]> = { current: [], 'acct-b': [] }
  const fixtureDonate = {
    generationCount: 0,
    lastNoticeAt: null as string | null,
    dismissedForever: false
  }
  const donateView = () => ({ ...fixtureDonate, threshold: 3, cooldownMs: 600000 })

  ipcMain.handle(IpcChannels.dataBootstrap, async () => ({
    ok: true,
    account: fixtureAccounts[0],
    total: fixtureAccounts[0]?.semesters[0]?.courses.length ?? 0,
    loaded: fixtureAccounts[0]?.semesters[0]?.courses.length ?? 0,
    semester: fixtureAccounts[0]?.semesters[0]?.name,
    warnings: []
  }))

  ipcMain.handle(IpcChannels.accountsList, async () => ({ accounts: fixtureAccounts }))
  ipcMain.handle(IpcChannels.accountsAdd, async () => ({
    ok: false,
    message: 'E2E không thêm tài khoản thật.'
  }))
  ipcMain.handle(IpcChannels.accountsRemove, async () => false)
  ipcMain.handle(IpcChannels.accountsEnsure, async (_event, id: string) => {
    const account = fixtureAccounts.find((item) => item.id === id)
    return account ? { ok: true, account } : { ok: false, message: 'không thấy' }
  })
  ipcMain.handle(IpcChannels.accountBlockedGet, async (_event, id: string) => {
    return fixtureBlocked[id] ?? []
  })
  ipcMain.handle(
    IpcChannels.accountBlockedSave,
    async (_event, payload: { accountId: string; cells: unknown }) => {
      fixtureBlocked[payload.accountId] = sanitizeBlocked(payload.cells)
      return true
    }
  )
  ipcMain.handle(IpcChannels.jointSolve, async (_event, payload: JointSolvePayload) => {
    const allCourses = cache.semesters.flatMap((semester) => semester.courses)
    const status: Record<string, CourseStatus> = {}
    const names: Record<string, string> = {}
    const sportCourses: string[] = []
    for (const course of allCourses) {
      status[course.code] = course.status
      names[course.code] = course.name
      if (groupOf(course) === SPORTS_GROUP) sportCourses.push(course.code)
    }
    const users = payload.users.map((request) => ({
      id: request.accountId,
      name:
        fixtureAccounts.find((account) => account.id === request.accountId)?.name ??
        request.accountId,
      courses: request.courses,
      sections: cache.sections,
      blocked: sanitizeBlocked(request.blocked),
      status,
      teacherPreferences: sanitizeTeacherPreferences(
        request.teacherPreferences,
        new Set(request.courses)
      )
    }))
    const result = solveJoint(users)
    if (!result.ok || !result.plan) {
      return {
        ok: false,
        message: result.reason ?? 'Không xếp được lịch chung.',
        suggestions: result.suggestions
      }
    }
    result.plan.shared = result.plan.shared.map((course) => ({
      ...course,
      courseName: names[course.courseCode]
    }))
    return { ok: true, plan: result.plan }
  })

  function teacherOptionsFor(courses: string[]): Record<string, string[]> {
    const options: Record<string, string[]> = {}
    for (const code of courses) {
      const teachers = new Set<string>()
      for (const section of cache.sections[code] ?? []) {
        if (section.teacher?.trim()) teachers.add(section.teacher.trim())
        for (const component of section.components) {
          if (component.teacher?.trim()) teachers.add(component.teacher.trim())
        }
      }
      options[code] = [...teachers].sort((a, b) => a.localeCompare(b, 'vi'))
    }
    return options
  }
  ipcMain.handle(IpcChannels.teacherOptionsGet, async (_event, courses: unknown) => {
    if (!Array.isArray(courses)) return { ok: false, options: {}, message: 'invalid' }
    return {
      ok: true,
      options: teacherOptionsFor(courses.filter((c): c is string => typeof c === 'string'))
    }
  })
  ipcMain.handle(
    IpcChannels.accountTeacherOptionsGet,
    async (_event, payload: { accountId?: unknown; courses?: unknown }) => {
      if (!payload || !Array.isArray(payload.courses))
        return { ok: false, options: {}, message: 'invalid' }
      return {
        ok: true,
        options: teacherOptionsFor(
          payload.courses.filter((c): c is string => typeof c === 'string')
        )
      }
    }
  )

  ipcMain.handle(IpcChannels.donateGet, async () => donateView())
  ipcMain.handle(IpcChannels.donateRecord, async () => {
    if (!fixtureDonate.dismissedForever) {
      fixtureDonate.generationCount += 1
      if (fixtureDonate.generationCount >= 3) {
        fixtureDonate.generationCount = 0
        fixtureDonate.lastNoticeAt = new Date().toISOString()
        return { shouldNotify: true, state: donateView() }
      }
    }
    return { shouldNotify: false, state: donateView() }
  })
  ipcMain.handle(IpcChannels.donateDismiss, async () => {
    fixtureDonate.dismissedForever = true
    fixtureDonate.generationCount = 0
    return donateView()
  })

  ipcMain.handle(IpcChannels.solveAlternatives, async () => ({ ok: true, options: {} }))
  ipcMain.handle(IpcChannels.updateGet, async () => ({ state: 'latest' }))
  ipcMain.handle(IpcChannels.updateCheck, async () => ({ state: 'latest' }))
  ipcMain.handle(IpcChannels.updateInstall, async () => undefined)
}
