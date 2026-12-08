import type { Course, SemesterCourses } from '@shared/types'

export const SPORTS_GROUP = 'sports'

const SPORT_NAME = /thể thao|thể dục|bơi|điền kinh|bóng chuyền|cầu lông|bóng rổ|bóng đá|bóng bàn|bóng ném|võ thuật|gym|fitness|chạy|cờ vua/i

/** Nhóm loại trừ lẫn nhau của môn (hiện tại: thể thao). */
export function groupOf(course: Course): string | null {
  if (course.code.startsWith('27') || SPORT_NAME.test(course.name)) return SPORTS_GROUP
  return null
}

export function isSelectable(course: Course): boolean {
  return course.status === 'open'
}

export function defaultSelectedForSemester(semester: SemesterCourses): string[] {
  return semester.courses
    .filter((course) => isSelectable(course) && groupOf(course) === null)
    .map((course) => course.code)
}

export function defaultSelectedCodes(semesters: SemesterCourses[]): string[] {
  const first = semesters[0]
  return first ? defaultSelectedForSemester(first) : []
}

/**
 * Chọn/bỏ chọn môn. Môn không hợp lệ bị khoá; nhóm thể thao chỉ giữ đúng một môn.
 */
export function toggleCourseSelection(
  course: Course,
  selected: string[],
  allCourses: Course[]
): string[] {
  if (!isSelectable(course)) return selected
  const isSelected = selected.includes(course.code)
  const group = groupOf(course)

  if (!group) {
    return isSelected ? selected.filter((code) => code !== course.code) : [...selected, course.code]
  }

  if (isSelected) return selected.filter((code) => code !== course.code)
  const groupCodes = new Set(
    allCourses.filter((item) => groupOf(item) === group).map((item) => item.code)
  )
  return [...selected.filter((code) => !groupCodes.has(code)), course.code]
}
