import { describe, expect, it } from 'vitest'
import { solveJoint, type JointUserInput } from '@services/joint'
import { overlaps } from '@shared/time'
import type { Block, Section } from '@shared/types'

const blk = (day: number, periods: number[], room = 'R'): Block => ({ day, periods, room })

function section(id: string, code: string, blocks: Block[]): Section {
  return {
    id,
    courseCode: code,
    name: id,
    cohorts: [],
    blocks,
    components: [{ name: id, blocks, full: false }],
    full: false
  }
}

function user(
  id: string,
  name: string,
  courses: string[],
  sections: Record<string, Section[]>,
  blocked: Block[] = []
): JointUserInput {
  return { id, name, courses, sections, blocked }
}

const sectionsAB = {
  A: [section('N01', 'A', [blk(2, [1])]), section('N02', 'A', [blk(3, [1])])],
  B: [section('N01', 'B', [blk(2, [2])]), section('N02', 'B', [blk(3, [2])])]
}

describe('UC-13 bộ giải học chung', () => {
  it('hai người học chung được cả hai môn', () => {
    const result = solveJoint([
      user('u1', 'An', ['A', 'B'], sectionsAB),
      user('u2', 'Bình', ['A', 'B'], sectionsAB)
    ])
    expect(result.ok).toBe(true)
    const plan = result.plan!
    expect(plan.fullSharedCourses).toBe(2)
    expect(plan.shared).toHaveLength(2)
    expect(plan.shared.every((course) => course.all && course.userNames.length === 2)).toBe(true)
  })

  it('ô bận riêng buộc chia lớp nhưng vẫn tối ưu môn còn lại', () => {
    const result = solveJoint([
      user('u1', 'An', ['A', 'B'], sectionsAB, [blk(2, [1])]),
      user('u2', 'Bình', ['A', 'B'], sectionsAB, [blk(3, [1])])
    ])
    expect(result.ok).toBe(true)
    const sharedCodes = result.plan!.shared.map((course) => course.courseCode)
    expect(sharedCodes).toEqual(['B'])
    expect(result.plan!.shared[0]?.all).toBe(true)
  })

  it('ba người tối đa môn học chung dù môn chọn khác nhau', () => {
    const result = solveJoint([
      user('u1', 'An', ['A', 'B'], sectionsAB),
      user('u2', 'Bình', ['A', 'B'], sectionsAB),
      user('u3', 'Chi', ['A'], sectionsAB)
    ])
    expect(result.ok).toBe(true)
    const plan = result.plan!
    const courseA = plan.shared.find((course) => course.courseCode === 'A')
    expect(courseA?.all).toBe(true)
    expect(courseA?.userNames).toHaveLength(3)
    expect(plan.shared.find((course) => course.courseCode === 'B')?.userNames).toHaveLength(2)
  })

  it('báo rõ khi một người không có lịch hợp lệ', () => {
    const conflict = section('N01', 'Z', [blk(2, [1])])
    const result = solveJoint([
      user('u1', 'An', ['A'], sectionsAB),
      user('u2', 'Bình', ['Z'], { Z: [conflict] }, [blk(2, [1])])
    ])
    expect(result.ok).toBe(false)
    expect(result.reason).toContain('Bình')
    expect(result.suggestions?.length).toBeGreaterThan(0)
  })

  it('vẫn dùng lớp đã đầy sinh viên', () => {
    const full: Section = {
      ...section('N01', 'A', [blk(2, [1])]),
      full: true,
      components: [{ name: 'N01', blocks: [blk(2, [1])], full: true }]
    }
    const result = solveJoint([
      user('u1', 'An', ['A'], { A: [full] }),
      user('u2', 'Bình', ['A'], { A: [full] })
    ])
    expect(result.ok).toBe(true)
    expect(result.plan?.shared[0]?.all).toBe(true)
  })

  it('mọi thời khóa biểu trả về đều hợp lệ với ô bận', () => {
    const blocked = [blk(2, [1])]
    const result = solveJoint([
      user('u1', 'An', ['A', 'B'], sectionsAB, blocked),
      user('u2', 'Bình', ['A', 'B'], sectionsAB, blocked)
    ])
    expect(result.ok).toBe(true)
    for (const userPlan of result.plan!.users) {
      const blocks = userPlan.solution.assignments.flatMap((assignment) => assignment.blocks)
      for (let i = 0; i < blocks.length; i += 1) {
        for (let j = i + 1; j < blocks.length; j += 1) {
          expect(overlaps(blocks[i] as Block, blocks[j] as Block)).toBe(false)
        }
      }
      for (const block of blocks) {
        expect(blocked.some((cell) => overlaps(block, cell))).toBe(false)
      }
    }
  })

  it('tôn trọng giáo viên mong muốn/không mong muốn của từng người', () => {
    const sharedSections = {
      A: [section('N01', 'A', [blk(2, [1])]), section('N02', 'A', [blk(3, [1])])]
    }
    sharedSections.A[0]!.teacher = 'GV X'
    sharedSections.A[1]!.teacher = 'GV Y'
    const result = solveJoint([
      user('u1', 'An', ['A'], sharedSections),
      {
        ...user('u2', 'Bình', ['A'], sharedSections),
        teacherPreferences: { A: { prefer: [], avoid: ['GV X'] } }
      }
    ])
    expect(result.ok).toBe(true)
    const plan = result.plan!
    expect(plan.users[1]?.solution.assignments[0]?.sectionId).toBe('N02')
    expect(plan.shared[0]?.sectionId).toBe('N02')
    expect(plan.shared[0]?.userNames).toHaveLength(2)
  })

  it('chạy trong thời gian hợp lý với 3 người × 7 môn', () => {
    const courses = Array.from({ length: 7 }, (_, course) => `C${course}`)
    const sections: Record<string, Section[]> = {}
    for (const [courseIndex, code] of courses.entries()) {
      sections[code] = Array.from({ length: 4 }, (_, index) =>
        section(`N${index}`, code, [blk(((courseIndex + index) % 6) + 2, [(index % 3) + 1])])
      )
    }
    const users = [1, 2, 3].map((n) => user(`u${n}`, `Người ${n}`, courses, sections))
    const startedAt = Date.now()
    const result = solveJoint(users, {
      restarts: 3,
      sweeps: 2,
      solverTimeMs: 120,
      generationBudgetMs: 5000,
      totalBudgetMs: 8000
    })
    expect(result.ok).toBe(true)
    expect(result.plan?.users).toHaveLength(3)
    expect(Date.now() - startedAt).toBeLessThan(10000)
  }, 20000)
})
