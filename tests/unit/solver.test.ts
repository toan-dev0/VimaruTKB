import { describe, expect, it } from 'vitest'
import {
  buildingOfRoom,
  sectionAlternatives,
  sectionVariants,
  solutionLayoutKey,
  solve,
  variantKey,
  variantTeachers
} from '@services/solver'
import type { Block, Section } from '@shared/types'

const blk = (day: number, periods: number[], room?: string): Block => ({ day, periods, room })

function section(
  id: string,
  courseCode: string,
  blocks: Block[],
  extra: Partial<Section> = {}
): Section {
  return {
    id,
    courseCode,
    name: id,
    cohorts: [],
    blocks,
    components: [{ name: id, blocks, full: extra.full ?? false }],
    full: false,
    ...extra
  }
}

describe('T-06 solver ràng buộc cứng', () => {
  it('trả nghiệm hợp lệ khi các lớp không trùng lịch', () => {
    const result = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1, 2])])],
        B: [section('N02', 'B', [blk(3, [3, 4])])]
      }
    })
    expect(result.solutions.length).toBeGreaterThan(0)
    const assignment = result.solutions[0]
    expect(assignment?.assignments.map((a) => a.courseCode).sort()).toEqual(['A', 'B'])
  })

  it('loại phương án trùng lịch, chọn phương án khác', () => {
    const result = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1, 2])]), section('N02', 'A', [blk(4, [1, 2])])],
        B: [section('N01', 'B', [blk(2, [1, 2])]), section('N02', 'B', [blk(5, [3, 4])])]
      }
    })
    const solution = result.solutions[0]
    expect(solution).toBeTruthy()
    const all = solution?.assignments.flatMap((a) => a.blocks) ?? []
    for (let i = 0; i < all.length; i += 1) {
      for (let j = i + 1; j < all.length; j += 1) {
        const first = all[i] as Block
        const second = all[j] as Block
        if (first.day === second.day) {
          expect(first.periods.some((p) => second.periods.includes(p))).toBe(false)
        }
      }
    }
  })

  it('tôn trọng ô người dùng đánh dấu bận', () => {
    const result = solve({
      courses: ['A'],
      sections: { A: [section('N01', 'A', [blk(2, [1, 2])])] },
      blocked: [blk(2, [2])]
    })
    expect(result.solutions).toHaveLength(0)
    expect(result.reason).toContain('A')
  })

  it('báo vô nghiệm khi môn không có lớp', () => {
    const result = solve({
      courses: ['A', 'B'],
      sections: { A: [section('N01', 'A', [blk(2, [1])])] }
    })
    expect(result.solutions).toHaveLength(0)
    expect(result.reason).toContain('B')
    expect(result.suggestions?.length).toBeGreaterThan(0)
  })

  it('ghim đúng lớp được chọn', () => {
    const result = solve({
      courses: ['A'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1])]), section('N02', 'A', [blk(3, [1])])]
      },
      fixed: { A: 'N02' }
    })
    expect(result.solutions[0]?.assignments[0]?.sectionId).toBe('N02')
    expect(variantKey({ sectionId: 'N02' })).toBe('N02')
    expect(variantKey({ sectionId: 'N04', cohort: 'TH1' })).toBe('N04.TH1')
  })

  it('ghim lớp không tồn tại thì vô nghiệm', () => {
    const result = solve({
      courses: ['A'],
      sections: { A: [section('N01', 'A', [blk(2, [1])])] },
      fixed: { A: 'N09' }
    })
    expect(result.solutions).toHaveLength(0)
    expect(result.reason).toContain('A')
  })

  it('loại lớp có giảng viên không mong muốn', () => {
    const result = solve({
      courses: ['A'],
      sections: {
        A: [
          section('N01', 'A', [blk(2, [1])], { teacher: 'GV Bị Tránh' }),
          section('N02', 'A', [blk(3, [1])], { teacher: 'GV Ổn' })
        ]
      },
      teacherPreferences: { A: { prefer: [], avoid: ['GV Bị Tránh'] } }
    })
    expect(result.solutions[0]?.assignments[0]?.sectionId).toBe('N02')
  })

  it('ưu tiên giáo viên mong muốn khi cùng hợp lệ', () => {
    const result = solve({
      courses: ['A'],
      sections: {
        A: [
          section('N01', 'A', [blk(2, [1])], { teacher: 'GV Thường' }),
          section('N02', 'A', [blk(3, [1])], { teacher: 'GV Mong Muốn' })
        ]
      },
      teacherPreferences: { A: { prefer: ['GV Mong Muốn'], avoid: [] } }
    })
    expect(result.solutions[0]?.assignments[0]?.sectionId).toBe('N02')
  })

  it('ưu tiên GV không làm mất nghiệm khi lớp mong muốn bị chặn', () => {
    const result = solve({
      courses: ['A'],
      sections: {
        A: [
          section('N01', 'A', [blk(2, [1])], { teacher: 'GV Thường' }),
          section('N02', 'A', [blk(3, [1])], { teacher: 'GV Mong Muốn' })
        ]
      },
      blocked: [blk(3, [1])],
      teacherPreferences: { A: { prefer: ['GV Mong Muốn'], avoid: [] } }
    })
    expect(result.solutions[0]?.assignments[0]?.sectionId).toBe('N01')
  })

  it('vô nghiệm khi chỉ còn lớp của GV bị tránh, báo gợi ý bỏ lựa chọn', () => {
    const result = solve({
      courses: ['A'],
      sections: { A: [section('N01', 'A', [blk(2, [1])], { teacher: 'GV Bị Tránh' })] },
      teacherPreferences: { A: { prefer: [], avoid: ['GV Bị Tránh'] } }
    })
    expect(result.solutions).toHaveLength(0)
    expect(result.reason).toContain('giảng viên không mong muốn')
    expect(result.suggestions).toContain('Bỏ giảng viên không mong muốn')
  })

  it('xét cả giảng viên thành phần TH của bundle', () => {
    const bundle: Section = {
      id: 'N04',
      courseCode: 'A',
      name: 'N04',
      cohorts: ['TH1'],
      blocks: [],
      components: [
        { name: 'N04', teacher: 'GV Lý Thuyết', blocks: [blk(3, [1])], full: false },
        {
          name: 'N04.TH1',
          cohort: 'TH1',
          teacher: 'GV Thực Hành',
          blocks: [blk(2, [1])],
          full: false
        }
      ],
      teacher: 'GV Lý Thuyết',
      full: false
    }
    const variant = sectionVariants(bundle)[0]!
    expect(variantTeachers(variant)).toEqual(['GV Lý Thuyết', 'GV Thực Hành'])
    const result = solve({
      courses: ['A'],
      sections: { A: [bundle] },
      teacherPreferences: { A: { prefer: [], avoid: ['GV Thực Hành'] } }
    })
    expect(result.solutions).toHaveLength(0)
  })

  it('gộp các lớp cùng khung giờ khi distinctLayouts bật', () => {
    const result = solve({
      courses: ['A'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1])]), section('N02', 'A', [blk(2, [1])])]
      },
      distinctLayouts: true
    })
    expect(result.solutions).toHaveLength(1)
    expect(result.solutions[0] && solutionLayoutKey(result.solutions[0])).toBe('2-1')
  })

  it('loại khung giờ đã xem khi tạo phương án khác', () => {
    const sections = {
      A: [
        section('N01', 'A', [blk(2, [1])]),
        section('N02', 'A', [blk(3, [1])]),
        section('N03', 'A', [blk(2, [1])])
      ]
    }
    const all = solve({ courses: ['A'], sections, distinctLayouts: true, maxSolutions: 12 })
    expect(all.solutions).toHaveLength(2)
    const firstKey = solutionLayoutKey(all.solutions[0]!)
    const next = solve({
      courses: ['A'],
      sections,
      distinctLayouts: true,
      excludeLayoutKeys: [firstKey]
    })
    expect(next.solutions).toHaveLength(1)
    expect(solutionLayoutKey(next.solutions[0]!)).not.toBe(firstKey)
  })

  it('nhận diện tòa nhà từ tên phòng', () => {
    expect(buildingOfRoom('312-A4')).toBe('A4')
    expect(buildingOfRoom('204A4')).toBe('A4')
    expect(buildingOfRoom('310-B5')).toBe('B5')
    expect(buildingOfRoom('304C2')).toBe('C2')
    expect(buildingOfRoom('DK4')).toBeNull()
  })

  it('không xếp hai môn khác tòa trong cùng buổi sáng', () => {
    const result = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        B: [section('N01', 'B', [blk(2, [2], '310-B5')])]
      }
    })
    expect(result.solutions).toHaveLength(0)
    expect(result.suggestions).toContain('Chọn lớp cùng tòa hoặc có tiết nghỉ giữa các tòa')
  })

  it('chỉ cho đổi tòa khi có ít nhất một tiết nghỉ giữa hai lớp', () => {
    const adjacent = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        B: [section('N01', 'B', [blk(2, [2], '310-B5')])]
      }
    })
    expect(adjacent.solutions).toHaveLength(0)

    const withGap = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        B: [section('N01', 'B', [blk(2, [3], '310-B5')])]
      }
    })
    expect(withGap.solutions.length).toBeGreaterThan(0)
  })

  it('phân biệt tòa cụ thể cùng chữ cái (A4 và A3)', () => {
    const result = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        B: [section('N01', 'B', [blk(2, [2], '402-A3')])]
      }
    })
    expect(result.solutions).toHaveLength(0)
  })

  it('cho phép cùng tòa trong một buổi và khác tòa ở buổi khác', () => {
    const sameBuilding = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        B: [section('N01', 'B', [blk(2, [2], '310-A4')])]
      }
    })
    expect(sameBuilding.solutions.length).toBeGreaterThan(0)

    const differentHalfDay = solve({
      courses: ['A', 'B'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        B: [section('N01', 'B', [blk(2, [7], '310-B5')])]
      }
    })
    expect(differentHalfDay.solutions.length).toBeGreaterThan(0)
  })

  it('thể chất được đi cùng tòa A/C nhưng không đi cùng B', () => {
    const withA = solve({
      courses: ['A', 'S'],
      sportCourses: ['S'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        S: [section('N01', 'S', [blk(2, [2], 'DK4')])]
      }
    })
    expect(withA.solutions.length).toBeGreaterThan(0)

    const withB = solve({
      courses: ['A', 'S'],
      sportCourses: ['S'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '310-B5')])],
        S: [section('N01', 'S', [blk(2, [2], 'DK4')])]
      }
    })
    expect(withB.solutions).toHaveLength(0)
  })

  it('thể chất cách tiết vẫn được cạnh tòa B, liền kề thì không', () => {
    const adjacentB = solve({
      courses: ['A', 'S'],
      sportCourses: ['S'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '310-B5')])],
        S: [section('N01', 'S', [blk(2, [2], 'DK4')])]
      }
    })
    expect(adjacentB.solutions).toHaveLength(0)

    const gapB = solve({
      courses: ['A', 'S'],
      sportCourses: ['S'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '310-B5')])],
        S: [section('N01', 'S', [blk(2, [3], 'DK4')])]
      }
    })
    expect(gapB.solutions.length).toBeGreaterThan(0)
  })

  it('thể chất ưu tiên có tiết nghỉ khi gần tòa A/C', () => {
    const result = solve({
      courses: ['A', 'S'],
      sportCourses: ['S'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1], '312-A4')])],
        S: [section('N01', 'S', [blk(2, [2], 'DK4')]), section('N02', 'S', [blk(2, [3], 'DK4')])]
      }
    })
    expect(result.solutions[0]?.assignments.find((a) => a.courseCode === 'S')?.sectionId).toBe(
      'N02'
    )
  })

  it('liệt kê các lớp khác cùng khung giờ để đổi lớp', () => {
    const sections = {
      A: [
        section('N01', 'A', [blk(2, [1], '312-A4')], { teacher: 'GV A' }),
        section('N02', 'A', [blk(2, [1], '312-A4')], { teacher: 'GV B' }),
        section('N03', 'A', [blk(3, [1], '312-A4')], { teacher: 'GV C' })
      ]
    }
    const chosen = {
      courseCode: 'A',
      sectionId: 'N01',
      section: sections.A[0]!,
      blocks: [blk(2, [1], '312-A4')]
    }
    const options = sectionAlternatives({ courses: ['A'], sections }, [chosen])
    expect(options.A?.map((item) => item.sectionId)).toEqual(['N01', 'N02'])
    expect(options.A?.some((item) => item.sectionId === 'N03')).toBe(false)
  })

  it('không gợi ý lớp khác giờ hoặc bị ô bận chặn', () => {
    const sections = {
      A: [
        section('N01', 'A', [blk(2, [1], '312-A4')]),
        section('N02', 'A', [blk(2, [1], '312-A4')]),
        section('N03', 'A', [blk(2, [2], '312-A4')])
      ]
    }
    const chosen = {
      courseCode: 'A',
      sectionId: 'N01',
      section: sections.A[0]!,
      blocks: [blk(2, [1], '312-A4')]
    }
    const options = sectionAlternatives({ courses: ['A'], sections, blocked: [blk(2, [1])] }, [
      chosen
    ])
    expect(options.A).toEqual([])
  })

  it('vẫn gợi ý lớp đã đầy cùng khung giờ', () => {
    const sections = {
      A: [
        section('N01', 'A', [blk(2, [1], '312-A4')]),
        section('N02', 'A', [blk(2, [1], '312-A4')], { full: true })
      ]
    }
    const chosen = {
      courseCode: 'A',
      sectionId: 'N01',
      section: sections.A[0]!,
      blocks: [blk(2, [1], '312-A4')]
    }
    const options = sectionAlternatives({ courses: ['A'], sections }, [chosen])
    expect(options.A?.map((item) => item.sectionId)).toEqual(['N01', 'N02'])
  })

  it('chỉ cho tối đa một buổi thể chất trong cùng buổi', () => {
    const result = solve({
      courses: ['S1', 'S2'],
      sportCourses: ['S1', 'S2'],
      sections: {
        S1: [section('N01', 'S1', [blk(2, [1], 'DK4')])],
        S2: [section('N01', 'S2', [blk(2, [2], 'BC2')])]
      }
    })
    expect(result.solutions).toHaveLength(0)
  })

  it('vẫn nhận lớp đã đầy sinh viên', () => {
    const result = solve({
      courses: ['A'],
      sections: { A: [section('N01', 'A', [blk(2, [1])], { full: true })] }
    })
    expect(result.solutions).toHaveLength(1)
    expect(result.solutions[0]?.assignments[0]?.section.id).toBe('N01')
  })

  it('bỏ qua môn Đã đạt / Không đủ điều kiện', () => {
    const result = solve({
      courses: ['A', 'P'],
      sections: {
        A: [section('N01', 'A', [blk(2, [1])])],
        P: [section('N01', 'P', [blk(3, [1])])]
      },
      status: { P: 'passed' }
    })
    expect(result.solutions[0]?.assignments.map((a) => a.courseCode)).toEqual(['A'])
  })
})

describe('T-06 bundle TH và nhóm thể thao', () => {
  const bundle: Section = {
    id: 'N04',
    courseCode: '17209',
    name: 'N04',
    cohorts: ['TH1', 'TH2'],
    blocks: [],
    components: [
      { name: 'N04', blocks: [blk(3, [6, 7])], full: false },
      { name: 'N04.TH1', cohort: 'TH1', blocks: [blk(2, [2, 3, 4, 5])], full: false },
      { name: 'N04.TH2', cohort: 'TH2', blocks: [blk(5, [6, 7])], full: false }
    ],
    full: false
  }

  it('tạo biến thể Lý thuyết + đúng một cohort TH', () => {
    const variants = sectionVariants(bundle)
    expect(variants).toHaveLength(2)
    expect(variants.map((v) => v.cohort)).toEqual(['TH1', 'TH2'])
    expect(variants[0]?.blocks).toHaveLength(2)
  })

  it('chọn cohort không vướng ô bận', () => {
    const result = solve({
      courses: ['17209'],
      sections: { '17209': [bundle] },
      blocked: [blk(2, [3])]
    })
    const assignment = result.solutions[0]?.assignments[0]
    expect(assignment?.cohort).toBe('TH2')
  })

  it('nhóm thể thao chỉ chọn đúng một môn', () => {
    const result = solve({
      courses: ['S1', 'S2'],
      sections: {
        S1: [section('N01', 'S1', [blk(2, [1, 2])])],
        S2: [section('N02', 'S2', [blk(2, [1, 2])])]
      },
      exclusiveGroups: [['S1', 'S2']]
    })
    const assignments = result.solutions[0]?.assignments ?? []
    expect(assignments).toHaveLength(1)
    expect(['S1', 'S2']).toContain(assignments[0]?.courseCode)
  })
})

describe('T-06 nghiệm kế tiếp và hiệu năng', () => {
  it('loại nghiệm đã xem (nogood) và báo hết', () => {
    const base = solve({
      courses: ['A'],
      sections: { A: [section('N01', 'A', [blk(2, [1, 2])])] }
    })
    const signature = base.solutions[0]?.signature
    expect(signature).toBeTruthy()
    const next = solve({
      courses: ['A'],
      sections: { A: [section('N01', 'A', [blk(2, [1, 2])])] },
      exclude: [signature as string]
    })
    expect(next.solutions).toHaveLength(0)
    expect(next.exhausted).toBe(true)
    expect(next.reason).toContain('hết phương án')
  })

  it('chạy nhanh với 10 môn × 6 lớp', () => {
    const sections: Record<string, Section[]> = {}
    const courses: string[] = []
    for (let course = 0; course < 10; course += 1) {
      const code = `C${course}`
      courses.push(code)
      sections[code] = Array.from({ length: 6 }, (_, index) =>
        section(`N${index}`, code, [blk(((course + index) % 6) + 2, [(index % 3) + 1])])
      )
    }
    const startedAt = Date.now()
    const result = solve({ courses, sections, timeLimitMs: 900 })
    const elapsed = Date.now() - startedAt
    expect(result.solutions.length).toBeGreaterThan(0)
    expect(elapsed).toBeLessThan(1000)
  })
})
