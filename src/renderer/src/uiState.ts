import { sanitizeTeacherPreferences } from '@shared/teacherPrefs'
import type { Block, TeacherPreferences } from '@shared/types'
import type { JointPlan } from '@services/joint'
import type { Solution } from '@services/solver'

const PREFIX = 'vimaru-tkb.ui.v1'

function storageKey(regId: string, name: string): string {
  return `${PREFIX}.${regId}.${name}`
}

function read(name: string, regId: string): unknown {
  try {
    const raw = localStorage.getItem(storageKey(regId, name))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function write(name: string, regId: string, value: unknown): void {
  try {
    localStorage.setItem(storageKey(regId, name), JSON.stringify(value))
  } catch {
    // Bộ nhớ cục bộ đầy/bị chặn: bỏ qua, không làm hỏng luồng xếp lịch.
  }
}

export function loadSelectedCourses(regId: string): string[] | null {
  const value = read('selectedCourses', regId)
  if (!Array.isArray(value)) return null
  return [
    ...new Set(
      value.filter((code): code is string => typeof code === 'string' && code.trim().length > 0)
    )
  ]
}

export function saveSelectedCourses(regId: string, codes: string[]): void {
  write('selectedCourses', regId, codes)
}

export function loadTeacherPrefs(regId: string): TeacherPreferences {
  return sanitizeTeacherPreferences(read('teacherPrefs', regId))
}

export function saveTeacherPrefs(regId: string, prefs: TeacherPreferences): void {
  write('teacherPrefs', regId, sanitizeTeacherPreferences(prefs))
}

export interface GroupAccountState {
  courses: string[]
  semesterName?: string
  teacherPrefs: TeacherPreferences
  blocked: Block[]
}

function sanitizeBlocks(value: unknown): Block[] {
  if (!Array.isArray(value)) return []
  const result: Block[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const block = item as Partial<Block>
    if (!Number.isInteger(block.day) || (block.day as number) < 2 || (block.day as number) > 7) {
      continue
    }
    if (!Array.isArray(block.periods)) continue
    const periods = [
      ...new Set(
        block.periods.filter(
          (period): period is number => Number.isInteger(period) && period >= 1 && period <= 10
        )
      )
    ].sort((a, b) => a - b)
    if (periods.length > 0) result.push({ day: block.day as number, periods })
  }
  return result
}

export function loadGroupAccountState(key: string): GroupAccountState | null {
  const value = read('groupAccount', key) as Partial<GroupAccountState> | null
  if (!value || typeof value !== 'object' || !Array.isArray(value.courses)) return null
  const courses = [
    ...new Set(value.courses.filter((code): code is string => typeof code === 'string'))
  ]
  return {
    courses,
    semesterName:
      typeof value.semesterName === 'string' && value.semesterName ? value.semesterName : undefined,
    teacherPrefs: sanitizeTeacherPreferences(value.teacherPrefs),
    blocked: sanitizeBlocks(value.blocked)
  }
}

export function saveGroupAccountState(key: string, state: GroupAccountState): void {
  write('groupAccount', key, {
    courses: state.courses,
    semesterName: state.semesterName,
    teacherPrefs: sanitizeTeacherPreferences(state.teacherPrefs),
    blocked: sanitizeBlocks(state.blocked)
  })
}

function isSolution(value: unknown): value is Solution {
  if (!value || typeof value !== 'object') return false
  const solution = value as Partial<Solution>
  if (!Array.isArray(solution.assignments)) return false
  if (typeof solution.score !== 'number' || typeof solution.signature !== 'string') return false
  return solution.assignments.every((assignment) => {
    if (!assignment || typeof assignment !== 'object') return false
    return (
      typeof assignment.courseCode === 'string' &&
      typeof assignment.sectionId === 'string' &&
      Boolean(assignment.section) &&
      Array.isArray(assignment.blocks)
    )
  })
}

export function loadPlannerSolution(regId: string, selectedKey: string): Solution | null {
  const value = read('plannerSolution', regId) as {
    selectedKey?: unknown
    solution?: unknown
  } | null
  if (!value || value.selectedKey !== selectedKey) return null
  return isSolution(value.solution) ? value.solution : null
}

export function savePlannerSolution(regId: string, selectedKey: string, solution: Solution): void {
  write('plannerSolution', regId, { selectedKey, solution })
}

function isJointPlan(value: unknown): value is JointPlan {
  if (!value || typeof value !== 'object') return false
  const plan = value as Partial<JointPlan>
  if (!Array.isArray(plan.users)) return false
  if (
    !plan.users.every((user) => user && typeof user.id === 'string' && isSolution(user.solution))
  ) {
    return false
  }
  return (
    Array.isArray(plan.shared) &&
    typeof plan.score === 'number' &&
    typeof plan.fullSharedCourses === 'number' &&
    typeof plan.coAttendance === 'number'
  )
}

export function loadGroupPlan(key: string): JointPlan | null {
  const value = read('groupPlan', key) as { key?: unknown; plan?: unknown } | null
  if (!value || value.key !== key) return null
  return isJointPlan(value.plan) ? value.plan : null
}

export function saveGroupPlan(key: string, plan: JointPlan): void {
  write('groupPlan', key, { key, plan })
}

export function clearUiState(): void {
  try {
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index)
      if (key?.startsWith(PREFIX)) localStorage.removeItem(key)
    }
  } catch {
    // Không truy cập được localStorage: coi như đã sạch.
  }
}
