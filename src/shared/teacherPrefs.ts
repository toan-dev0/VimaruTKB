import type { TeacherPreference, TeacherPreferences } from './types'

const COURSE_CODE = /^[A-Za-z0-9._-]{2,20}$/
const MAX_TEACHERS = 30
const MAX_TEACHER_LENGTH = 80

function cleanTeachers(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') continue
    const name = item.trim()
    if (!name || name.length > MAX_TEACHER_LENGTH) continue
    if (seen.has(name)) continue
    seen.add(name)
    result.push(name)
    if (result.length >= MAX_TEACHERS) break
  }
  return result
}

export function emptyTeacherPreference(): TeacherPreference {
  return { prefer: [], avoid: [] }
}

export function getTeacherPreference(
  preferences: TeacherPreferences,
  courseCode: string
): TeacherPreference {
  return preferences[courseCode] ?? emptyTeacherPreference()
}

/** Chuẩn hoá dữ liệu từ IPC: chỉ giữ môn hợp lệ, tên giảng viên hợp lệ; avoid thắng prefer. */
export function sanitizeTeacherPreferences(
  value: unknown,
  allowedCourses?: Set<string>
): TeacherPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: TeacherPreferences = {}
  for (const [courseCode, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!COURSE_CODE.test(courseCode)) continue
    if (allowedCourses && !allowedCourses.has(courseCode)) continue
    if (!raw || typeof raw !== 'object') continue
    const candidate = raw as Partial<TeacherPreference>
    const avoid = cleanTeachers(candidate.avoid)
    const prefer = cleanTeachers(candidate.prefer).filter((name) => !avoid.includes(name))
    if (prefer.length === 0 && avoid.length === 0) continue
    result[courseCode] = { prefer, avoid }
  }
  return result
}

/** Nhấn 1 giảng viên: trung lập → mong muốn → không mong muốn → trung lập. */
export function toggleTeacherState(
  preferences: TeacherPreferences,
  courseCode: string,
  teacher: string
): TeacherPreferences {
  const name = teacher.trim()
  if (!name) return preferences
  const current = getTeacherPreference(preferences, courseCode)
  let prefer = current.prefer
  let avoid = current.avoid

  if (current.prefer.includes(name)) {
    prefer = current.prefer.filter((item) => item !== name)
    avoid = [...current.avoid, name]
  } else if (current.avoid.includes(name)) {
    avoid = current.avoid.filter((item) => item !== name)
  } else {
    prefer = [...current.prefer, name]
  }

  const next: TeacherPreferences = { ...preferences }
  if (prefer.length === 0 && avoid.length === 0) delete next[courseCode]
  else next[courseCode] = { prefer, avoid }
  return next
}
