import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ResultView from '@renderer/components/ResultView'
import type { Section } from '@shared/types'
import type { Solution } from '@services/solver'

const blocks = [
  {
    day: 3,
    periods: [6, 7],
    room: '312-A4',
    startDate: '2026-02-15',
    endDate: '2026-05-29'
  }
]
const section: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: ['TH1'],
  blocks,
  components: [
    { name: 'N04.TH1', cohort: 'TH1', blocks, teacher: 'Nguyễn Vương Thịnh', full: false }
  ],
  teacher: 'Nguyễn Vương Thịnh',
  capacity: 40,
  enrolled: 7,
  full: false
}

const solution: Solution = {
  assignments: [{ courseCode: '17209', sectionId: 'N04', cohort: 'TH1', section, blocks }],
  score: 100,
  signature: '17209:N04.TH1'
}

describe('UC-09 hiển thị kết quả', () => {
  it('render TKB bằng tên môn và bảng chi tiết khớp nghiệm', () => {
    render(<ResultView solution={solution} courseNames={{ '17209': 'Lý thuyết đồ thị' }} />)
    expect(screen.getByText('Thời khóa biểu tuần')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thứ 3 tiết 6' })).toHaveTextContent(
      'Lý thuyết đồ thị'
    )
    expect(screen.getByRole('button', { name: 'Thứ 3 tiết 7' })).toHaveTextContent(
      'Lý thuyết đồ thị'
    )
    expect(document.querySelector('table.result-table')?.textContent).toContain('N04.TH1')
    expect(document.querySelector('table.result-table')?.textContent).toContain('Lý thuyết đồ thị')
    expect(document.querySelector('table.result-table')?.textContent).toContain('312-A4')
    expect(document.querySelector('table.result-table')?.textContent).toContain(
      'Từ 15/02/2026 đến 29/05/2026'
    )
    expect(document.querySelector('table.result-table')?.textContent).not.toContain('Thứ 3 tiết')
    expect(screen.getByText('Nguyễn Vương Thịnh')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Thời gian' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Phòng' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Loại lớp' })).not.toBeInTheDocument()
  })

  it('tách dòng Lý thuyết và Thực hành với thời gian riêng', () => {
    const ltBlocks = [
      {
        day: 3,
        periods: [6, 7],
        room: '312-A4',
        startDate: '2026-02-15',
        endDate: '2026-05-29'
      }
    ]
    const thBlocks = [
      {
        day: 2,
        periods: [2, 3],
        room: '317-A4',
        startDate: '2026-04-05',
        endDate: '2026-05-29'
      }
    ]
    const bundle: Section = {
      id: 'N04',
      courseCode: '17209',
      name: 'N04',
      cohorts: ['TH1'],
      blocks: [...ltBlocks, ...thBlocks],
      components: [
        { name: 'N04', blocks: ltBlocks, teacher: 'GV Lý Thuyết', full: false },
        { name: 'N04.TH1', cohort: 'TH1', blocks: thBlocks, teacher: 'GV Thực Hành', full: false }
      ],
      teacher: 'GV Lý Thuyết',
      full: false
    }
    const mixed: Solution = {
      assignments: [
        {
          courseCode: '17209',
          sectionId: 'N04',
          cohort: 'TH1',
          section: bundle,
          blocks: [...ltBlocks, ...thBlocks]
        }
      ],
      score: 100,
      signature: '17209:N04.TH1'
    }
    render(<ResultView solution={mixed} courseNames={{ '17209': 'Lý thuyết đồ thị' }} />)
    const table = document.querySelector('table.result-table') as HTMLElement
    expect(table.textContent).toContain('N04')
    expect(table.textContent).toContain('N04.TH1')
    expect(table.textContent).toContain('Từ 15/02/2026 đến 29/05/2026')
    expect(table.textContent).toContain('Từ 05/04/2026 đến 29/05/2026')
    expect(table.textContent).toContain('312-A4')
    expect(table.textContent).toContain('317-A4')
    expect(table.textContent).toContain('GV Lý Thuyết')
    expect(table.textContent).toContain('GV Thực Hành')
  })

  it('trạng thái rỗng khi chưa có nghiệm', () => {
    render(<ResultView solution={null} />)
    expect(screen.getByText(/Chưa có phương án/)).toBeInTheDocument()
  })

  it('báo vi phạm khi nghiệm dùng ô bận', () => {
    render(<ResultView solution={solution} blocked={[{ day: 3, periods: [7] }]} />)
    expect(screen.getByRole('alert')).toHaveTextContent('vi phạm')
  })

  it('báo vi phạm khi hai lớp trùng lịch', () => {
    const second: Solution = {
      assignments: [
        ...solution.assignments,
        {
          courseCode: '17212',
          sectionId: 'N01',
          section: { ...section, id: 'N01', courseCode: '17212' },
          blocks
        }
      ],
      score: 100,
      signature: '17209:N04.TH1|17212:N01'
    }
    render(<ResultView solution={second} />)
    expect(screen.getByRole('alert')).toHaveTextContent('trùng lịch')
  })
})
