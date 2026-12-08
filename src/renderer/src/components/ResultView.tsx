import { overlapsAny } from '@shared/time'
import type { Block } from '@shared/types'
import type { Solution } from '@services/solver'
import TimetableGrid from './TimetableGrid'

export interface ResultViewProps {
  solution: Solution | null
  blocked?: Block[]
  showGrid?: boolean
}

function formatBlocks(blocks: Block[]): string {
  return blocks
    .map(
      (block) =>
        `Thứ ${block.day} tiết ${block.periods.join(',')}${block.room ? ` – ${block.room}` : ''}`
    )
    .join('; ')
}

export default function ResultView({
  solution,
  blocked = [],
  showGrid = true
}: ResultViewProps): React.JSX.Element {
  if (!solution) {
    return (
      <div className="empty-state">
        <p className="muted">Chưa có phương án thời khóa biểu. Bấm “Tạo thời khóa biểu”.</p>
      </div>
    )
  }

  const violations = solution.assignments.flatMap((assignment) =>
    assignment.blocks.filter((block) => overlapsAny(block, blocked))
  )

  return (
    <div className="result-view">
      {violations.length > 0 && (
        <p className="notice error" role="alert">
          Phương án vi phạm ô bận/trùng lịch ({violations.length} ô). Hãy tạo phương án khác.
        </p>
      )}
      {showGrid && <TimetableGrid blocked={blocked} placements={solution.assignments} readOnly />}
      <table className="data-table result-table">
        <thead>
          <tr>
            <th>Môn</th>
            <th>Mã lớp</th>
            <th>Lịch</th>
            <th>Phòng</th>
            <th>Giảng viên</th>
          </tr>
        </thead>
        <tbody>
          {solution.assignments.map((assignment) => (
            <tr key={`${assignment.courseCode}-${assignment.sectionId}-${assignment.cohort ?? ''}`}>
              <td>{assignment.courseCode}</td>
              <td>
                {assignment.sectionId}
                {assignment.cohort ? `.${assignment.cohort}` : ''}
              </td>
              <td>{formatBlocks(assignment.blocks)}</td>
              <td>
                {[...new Set(assignment.blocks.map((b) => b.room).filter(Boolean))].join(', ')}
              </td>
              <td>{assignment.section.teacher ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
