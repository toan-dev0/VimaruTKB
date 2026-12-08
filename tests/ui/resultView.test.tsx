import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ResultView from '@renderer/components/ResultView'
import type { Section } from '@shared/types'
import type { Solution } from '@services/solver'

const blocks = [{ day: 3, periods: [6, 7], room: '312-A4' }]
const section: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: ['TH1'],
  blocks,
  components: [{ name: 'N04', blocks, full: false }],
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
  it('render TKB tuần và bảng lớp khớp nghiệm', () => {
    render(<ResultView solution={solution} />)
    expect(screen.getByText('Thời khóa biểu tuần')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thứ 3 tiết 6' })).toHaveTextContent('17209')
    expect(screen.getByRole('button', { name: 'Thứ 3 tiết 7' })).toHaveTextContent('N04.TH1')
    expect(screen.getByText('312-A4')).toBeInTheDocument()
    expect(screen.getByText('Nguyễn Vương Thịnh')).toBeInTheDocument()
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
