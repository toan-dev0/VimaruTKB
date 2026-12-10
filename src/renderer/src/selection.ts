import type { Course, SemesterCourses } from '@shared/types'
import { groupOf, SPORTS_GROUP } from '@shared/courseGroups'

export { groupOf, SPORTS_GROUP }

export function isSelectable(course: Course): boolean {
  return course.status === 'open'
}

export function defaultSelectedForSemester(semester: SemesterCourses): string[] {
  return semester.courses
    .filter((course) => isSelectable(course) && course.kind === 'required')
    .map((course) => course.code)
}

export function defaultSelectedCodes(semesters: SemesterCourses[]): string[] {
  const first = semesters[0]
  return first ? defaultSelectedForSemester(first) : []
}

/**
 * Trước v0.9.0, mặc định cũ tick mọi môn `open` không thuộc nhóm thể thao — tức là
 * tick cả môn tự chọn. Nhận diện lựa chọn còn nguyên mặc định cũ để áp dụng lại
 * mặc định mới (chỉ môn bắt buộc) mà không xoá lựa chọn người dùng đã sửa tay.
 */
export function isLegacyDefaultSelection(semester: SemesterCourses, selected: string[]): boolean {
  const legacy = semester.courses
    .filter((course) => isSelectable(course) && groupOf(course) === null)
    .map((course) => course.code)
  if (legacy.length !== selected.length) return false
  const selectedSet = new Set(selected)
  return legacy.every((code) => selectedSet.has(code))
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
