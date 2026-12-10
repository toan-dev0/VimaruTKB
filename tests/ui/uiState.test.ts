import { describe, expect, it } from 'vitest'
import {
  clearUiState,
  loadGroupAccountState,
  loadPlannerSolution,
  loadSelectedCourses,
  loadTeacherPrefs,
  saveGroupAccountState,
  savePlannerSolution,
  saveSelectedCourses,
  saveTeacherPrefs
} from '@renderer/uiState'
import type { Solution } from '@services/solver'

const section = {
  id: 'N01',
  courseCode: 'A1',
  name: 'N01',
  cohorts: [],
  blocks: [{ day: 2, periods: [1, 2], room: 'P1' }],
  components: [],
  full: false
}

const solution: Solution = {
  assignments: [
    {
      courseCode: 'A1',
      sectionId: 'N01',
      section,
      blocks: [{ day: 2, periods: [1, 2], room: 'P1' }]
    }
  ],
  score: 1,
  signature: 'A1:N01'
}

describe('UC-26 giữ dữ liệu giao diện', () => {
  it('lưu và khôi phục môn đã chọn, kể cả danh sách rỗng', () => {
    expect(loadSelectedCourses('r1')).toBeNull()
    saveSelectedCourses('r1', ['A1', 'A1', 'B2'])
    expect(loadSelectedCourses('r1')).toEqual(['A1', 'B2'])
    saveSelectedCourses('r1', [])
    expect(loadSelectedCourses('r1')).toEqual([])
  })

  it('chuẩn hoá giảng viên mong muốn/không mong muốn khi lưu', () => {
    saveTeacherPrefs('r1', {
      A1: { prefer: ['GV A', 'GV A'], avoid: ['GV B', 'GV A'] }
    })
    expect(loadTeacherPrefs('r1')).toEqual({
      A1: { prefer: [], avoid: ['GV B', 'GV A'] }
    })
  })

  it('lưu phương án đang chọn theo đúng bộ môn', () => {
    savePlannerSolution('r1', 'A1|B2', solution)
    expect(loadPlannerSolution('r1', 'A1|B2')).toEqual(solution)
    expect(loadPlannerSolution('r1', 'A1')).toBeNull()
  })

  it('lưu trạng thái từng tài khoản nhóm và lọc dữ liệu bẩn', () => {
    saveGroupAccountState('SV1', {
      courses: ['A1', 'A1'],
      semesterName: 'HỌC KỲ 4',
      teacherPrefs: { A1: { prefer: ['GV A'], avoid: [] } },
      blocked: [{ day: 3, periods: [4] }]
    })
    expect(loadGroupAccountState('SV1')).toEqual({
      courses: ['A1'],
      semesterName: 'HỌC KỲ 4',
      teacherPrefs: { A1: { prefer: ['GV A'], avoid: [] } },
      blocked: [{ day: 3, periods: [4] }]
    })
  })

  it('xoá toàn bộ dữ liệu giao diện đã lưu', () => {
    saveSelectedCourses('r1', ['A1'])
    saveTeacherPrefs('r1', { A1: { prefer: ['GV A'], avoid: [] } })
    clearUiState()
    expect(loadSelectedCourses('r1')).toBeNull()
    expect(loadTeacherPrefs('r1')).toEqual({})
  })
})
