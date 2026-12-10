import { describe, expect, it } from 'vitest'
import {
  defaultSelectedForSemester,
  groupOf,
  isLegacyDefaultSelection,
  isSelectable,
  toggleCourseSelection
} from '../../src/renderer/src/selection'
import type { Course } from '@shared/types'

const courses: Course[] = [
  {
    code: '17209',
    name: 'Lý thuyết đồ thị',
    credits: 3,
    status: 'open',
    semester: 'HK4',
    kind: 'required'
  },
  {
    code: '25105',
    name: 'Anh văn cơ bản 3',
    credits: 4,
    status: 'passed',
    semester: 'HK4',
    kind: 'required'
  },
  {
    code: '17414',
    name: 'Quản lý dự án Công nghệ thông tin',
    credits: 3,
    status: 'open',
    semester: 'HK4',
    kind: 'elective'
  },
  {
    code: '27101',
    name: 'Kỹ thuật bơi lội',
    credits: 1,
    status: 'open',
    semester: 'HK4',
    kind: 'elective'
  },
  {
    code: '27102',
    name: 'Kỹ thuật điền kinh',
    credits: 1,
    status: 'open',
    semester: 'HK4',
    kind: 'elective'
  },
  {
    code: '17901',
    name: 'Thực tập tốt nghiệp',
    credits: 4,
    status: 'notEligible',
    semester: 'HK8',
    kind: 'required'
  }
]

describe('UC-06 chọn môn', () => {
  it('mặc định chỉ tick môn bắt buộc, không tick tự chọn', () => {
    expect(defaultSelectedForSemester({ name: 'HK4', courses })).toEqual(['17209'])
  })

  it('môn Đã đạt / Không đủ điều kiện không chọn được', () => {
    expect(isSelectable(courses[1] as Course)).toBe(false)
    expect(toggleCourseSelection(courses[1] as Course, [], courses)).toEqual([])
    expect(isSelectable(courses[5] as Course)).toBe(false)
  })

  it('nhóm thể thao chỉ chọn một môn', () => {
    expect(groupOf(courses[3] as Course)).toBe('sports')
    const first = toggleCourseSelection(courses[3] as Course, [], courses)
    expect(first).toEqual(['27101'])
    const second = toggleCourseSelection(courses[4] as Course, first, courses)
    expect(second).toEqual(['27102'])
  })

  it('bỏ chọn môn thường và thể thao', () => {
    const selected = toggleCourseSelection(courses[0] as Course, [], courses)
    expect(toggleCourseSelection(courses[0] as Course, selected, courses)).toEqual([])
    const sport = toggleCourseSelection(courses[3] as Course, [], courses)
    expect(toggleCourseSelection(courses[3] as Course, sport, courses)).toEqual([])
  })

  it('nhận diện lựa chọn mặc định cũ để áp dụng lại mặc định mới', () => {
    const semester = { name: 'HK4', courses }
    expect(isLegacyDefaultSelection(semester, ['17209', '17414'])).toBe(true)
    expect(isLegacyDefaultSelection(semester, ['17209'])).toBe(false)
    expect(isLegacyDefaultSelection(semester, ['17209', '17414', '27101'])).toBe(false)
  })

  it('môn tự chọn vẫn chọn/bỏ chọn thủ công được', () => {
    const selected = toggleCourseSelection(courses[2] as Course, [], courses)
    expect(selected).toEqual(['17414'])
    expect(toggleCourseSelection(courses[2] as Course, selected, courses)).toEqual([])
  })
})
