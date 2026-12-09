import { useEffect, useMemo, useState } from 'react'
import { DAYS, PERIODS } from '@shared/time'
import { solutionLayoutKey, type Solution } from '@services/solver'

export interface PlanGalleryProps {
  solutions: Solution[]
  selectedIndex: number
  onSelect: (index: number) => void
}

function occupiedCells(solution: Solution): Set<string> {
  const cells = new Set<string>()
  for (const assignment of solution.assignments) {
    for (const block of assignment.blocks) {
      for (const period of block.periods) cells.add(`${block.day}-${period}`)
    }
  }
  return cells
}

function daysText(solution: Solution): string {
  const days = [
    ...new Set(solution.assignments.flatMap((assignment) => assignment.blocks.map((b) => b.day)))
  ].sort((a, b) => a - b)
  return days.map((day) => `Thứ ${day}`).join(', ')
}

const PAGE_SIZE = 24

export default function PlanGallery({
  solutions,
  selectedIndex,
  onSelect
}: PlanGalleryProps): React.JSX.Element | null {
  const [page, setPage] = useState(0)
  useEffect(() => {
    setPage(0)
  }, [solutions.length])

  const pageCount = Math.max(1, Math.ceil(solutions.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const visible = useMemo(() => {
    const start = currentPage * PAGE_SIZE
    return solutions.slice(start, start + PAGE_SIZE).map((solution, offset) => ({
      solution,
      index: start + offset,
      cells: occupiedCells(solution),
      days: daysText(solution)
    }))
  }, [solutions, currentPage])
  if (solutions.length <= 1) return null

  return (
    <section className="plan-gallery" aria-labelledby="plan-gallery-title">
      <div className="section-head">
        <h3 id="plan-gallery-title">Các khung giờ có thể chọn ({solutions.length})</h3>
        <span className="muted small">Mỗi phương án có khung giờ khác nhau</span>
      </div>
      <div className="plan-gallery-list">
        {visible.map(({ solution, index, cells, days }) => {
          const active = index === selectedIndex
          return (
            <button
              key={`${solutionLayoutKey(solution)}-${index}`}
              type="button"
              className={`plan-card ${active ? 'selected' : ''}`}
              aria-pressed={active}
              aria-label={`Phương án ${index + 1}: ${days}`}
              onClick={() => onSelect(index)}
            >
              <div className="plan-card-title">Phương án {index + 1}</div>
              <div className="mini-timetable" aria-hidden="true">
                {PERIODS.map((period) =>
                  DAYS.map((day) => (
                    <span
                      key={`${day}-${period}`}
                      className={`mini-cell ${cells.has(`${day}-${period}`) ? 'on' : ''}`}
                    />
                  ))
                )}
              </div>
              <div className="plan-card-meta">{days}</div>
              <div className="plan-card-meta">{solution.assignments.length} môn học</div>
            </button>
          )
        })}
      </div>
      {pageCount > 1 && (
        <div className="plan-gallery-pager">
          <button
            type="button"
            className="secondary"
            disabled={currentPage === 0}
            onClick={() => setPage((value) => Math.max(0, value - 1))}
          >
            Trang trước
          </button>
          <span className="muted small">
            Trang {currentPage + 1}/{pageCount}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
          >
            Trang sau
          </button>
        </div>
      )}
    </section>
  )
}
