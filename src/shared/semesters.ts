import type { SemesterCourses } from './types'

/** Đọc số học kỳ từ tên như "HỌC KỲ 4", "Hoc ky 4", "HK4". */
export function semesterNumber(name: string): number | null {
  const match = name.match(/(?:học\s*kỳ|hoc\s*ky|hk)\s*(\d+)/i)
  if (!match) return null
  const value = Number(match[1])
  return Number.isFinite(value) && value > 0 ? value : null
}

/**
 * Chỉ giữ các học kỳ cùng chẵn/lẻ với học kỳ hiện tại và không vượt quá nó.
 * Ví dụ hiện tại HỌC KỲ 4 → giữ HỌC KỲ 2 và HỌC KỲ 4.
 */
export function filterSemestersForCurrent(semesters: SemesterCourses[]): SemesterCourses[] {
  const current = semesterNumber(semesters[0]?.name ?? '')
  if (current === null) return semesters
  const parity = current % 2
  const filtered = semesters.filter((semester) => {
    const value = semesterNumber(semester.name)
    return value !== null && value <= current && value % 2 === parity
  })
  return filtered.length > 0 ? filtered : semesters
}
