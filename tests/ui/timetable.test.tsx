import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import TimetableGrid from '@renderer/components/TimetableGrid'
import type { PlacedSection } from '@services/solver'
import type { Section } from '@shared/types'

const section: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: [],
  blocks: [{ day: 2, periods: [1, 2], room: 'A1' }],
  components: [],
  full: false
}

const placement: PlacedSection = {
  courseCode: '17209',
  sectionId: 'N04',
  section,
  blocks: [{ day: 2, periods: [1, 2], room: 'A1' }]
}

describe('UC-05 lưới thời khóa biểu', () => {
  it('render đúng thứ 2..7 và tiết 1..10, có vạch sáng/chiều', () => {
    render(<TimetableGrid blocked={[]} />)
    for (let day = 2; day <= 7; day += 1) {
      expect(screen.getByRole('columnheader', { name: `Thứ ${day}` })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('button')).toHaveLength(60)
    expect(screen.getByText('Sáng · Chiều')).toBeInTheDocument()
  })

  it('toggle ô bận và phản ánh trạng thái', () => {
    const onToggle = vi.fn()
    render(<TimetableGrid blocked={[{ day: 3, periods: [2] }]} onToggle={onToggle} />)

    const blockedCell = screen.getByRole('button', { name: 'Thứ 3 tiết 2' })
    expect(blockedCell).toHaveAttribute('aria-pressed', 'true')
    expect(blockedCell).toHaveTextContent('Bận')

    fireEvent.click(screen.getByRole('button', { name: 'Thứ 4 tiết 7' }))
    expect(onToggle).toHaveBeenCalledWith(4, 7)
  })

  it('ghi (TH1) ở ô thực hành, lý thuyết giữ tên môn', () => {
    const ltBlocks = [{ day: 3, periods: [6, 7], room: '312-A4' }]
    const thBlocks = [{ day: 2, periods: [2, 3], room: '317-A4' }]
    const bundle: Section = {
      id: 'N04',
      courseCode: '17209',
      name: 'N04',
      cohorts: ['TH1'],
      blocks: [...ltBlocks, ...thBlocks],
      components: [
        { name: 'N04', blocks: ltBlocks, teacher: 'GV LT', full: false },
        { name: 'N04.TH1', cohort: 'TH1', blocks: thBlocks, teacher: 'GV TH', full: false }
      ],
      teacher: 'GV LT',
      full: false
    }
    render(
      <TimetableGrid
        blocked={[]}
        placements={[
          {
            courseCode: '17209',
            sectionId: 'N04',
            cohort: 'TH1',
            section: bundle,
            blocks: [...ltBlocks, ...thBlocks]
          }
        ]}
        courseNames={{ '17209': 'Lý thuyết đồ thị' }}
      />
    )
    expect(screen.getByRole('button', { name: 'Thứ 3 tiết 6' })).toHaveTextContent(
      'Lý thuyết đồ thị'
    )
    expect(screen.getByRole('button', { name: 'Thứ 3 tiết 6' })).not.toHaveTextContent('TH1')
    expect(screen.getByRole('button', { name: 'Thứ 2 tiết 2' })).toHaveTextContent(
      'Lý thuyết đồ thị (TH1)'
    )
  })

  it('chỉ hiển thị tên học phần trên lưới', () => {
    render(
      <TimetableGrid
        blocked={[]}
        placements={[placement]}
        courseNames={{ '17209': 'Lý thuyết đồ thị' }}
      />
    )
    const cell = screen.getByRole('button', { name: 'Thứ 2 tiết 1' })
    expect(cell).toHaveTextContent('Lý thuyết đồ thị')
    expect(cell).not.toHaveTextContent('17209')
    expect(cell).toHaveAttribute('title', 'Lý thuyết đồ thị · N04')
    const continued = screen.getByRole('button', { name: 'Thứ 2 tiết 2' })
    expect(continued).toBeEmptyDOMElement()
    expect(continued.closest('td')).toHaveClass('merged-top')
  })
})
