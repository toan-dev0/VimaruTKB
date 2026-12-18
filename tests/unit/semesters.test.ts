import { describe, expect, it } from 'vitest'
import { filterSemestersForCurrent, semesterNumber } from '../../src/shared/semesters'
import type { SemesterCourses } from '@shared/types'

const list = Array.from({ length: 8 }, (_, index) => ({
  name: `HỌC KỲ ${index + 1}`,
  courses: []
})) as SemesterCourses[]

describe('lọc học kỳ theo chẵn/lẻ và ≤ hiện tại', () => {
  it('đọc số học kỳ từ nhiều kiểu tên', () => {
    expect(semesterNumber('HỌC KỲ 4')).toBe(4)
    expect(semesterNumber('Hoc ky 4')).toBe(4)
    expect(semesterNumber('HK4')).toBe(4)
    expect(semesterNumber('Không rõ')).toBeNull()
  })

  it('HK4 giữ HK2 và HK4', () => {
    const current = [list[3]!, ...list.filter((_, index) => index !== 3)]
    expect(filterSemestersForCurrent(current).map((item) => item.name)).toEqual([
      'HỌC KỲ 4',
      'HỌC KỲ 2'
    ])
  })

  it('HK3 giữ HK1 và HK3', () => {
    const current = [list[2]!, ...list.filter((_, index) => index !== 2)]
    expect(filterSemestersForCurrent(current).map((item) => item.name)).toEqual([
      'HỌC KỲ 3',
      'HỌC KỲ 1'
    ])
  })

  it('HK8 giữ các kỳ chẵn', () => {
    const current = [list[7]!, ...list.filter((_, index) => index !== 7)]
    expect(filterSemestersForCurrent(current).map((item) => item.name)).toEqual([
      'HỌC KỲ 8',
      'HỌC KỲ 2',
      'HỌC KỲ 4',
      'HỌC KỲ 6'
    ])
  })
})
