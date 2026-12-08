import { ipcMain } from 'electron'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { writeFile } from 'node:fs/promises'
import { IpcChannels, type SolvePayload, type ReceiptPayload, type IcsPayload } from '@shared/ipc'
import type { Block, CourseStatus, Section, SemesterCache } from '@shared/types'
import { groupOf } from '@shared/courseGroups'
import { solve } from '@services/solver'
import { parseCurriculum } from './vimaru/curriculum'
import { parseSections } from './vimaru/sections'
import { buildReceipt, sanitizeReceiptBlocks, type ReceiptAssignment } from './export/receipt'
import { buildIcs } from './export/ics'
import { sanitizeBlocked } from './store/blocked'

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
      exclude: payload.exclude ?? [],
      exclusiveGroups: [...groups.values()]
    })
    return { ok: true, result }
  })
}
