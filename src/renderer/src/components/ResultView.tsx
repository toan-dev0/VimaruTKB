import { useState } from 'react'
import { overlaps, overlapsAny } from '@shared/time'
import type { Block } from '@shared/types'
import type { ReceiptAssignmentPayload } from '@shared/ipc'
import type { Solution } from '@services/solver'
import TimetableGrid from './TimetableGrid'

export interface ResultViewProps {
  solution: Solution | null
  blocked?: Block[]
  showGrid?: boolean
  allowRegistration?: boolean
}

function formatBlocks(blocks: Block[]): string {
  return blocks
    .map(
      (block) =>
        `Thứ ${block.day} tiết ${block.periods.join(',')}${block.room ? ` – ${block.room}` : ''}`
    )
    .join('; ')
}

function countViolations(solution: Solution, blocked: Block[]): number {
  const assignmentBlocks = solution.assignments.flatMap((assignment) => assignment.blocks)
  let violations = assignmentBlocks.filter((block) => overlapsAny(block, blocked)).length
  for (let i = 0; i < assignmentBlocks.length; i += 1) {
    for (let j = i + 1; j < assignmentBlocks.length; j += 1) {
      if (overlaps(assignmentBlocks[i] as Block, assignmentBlocks[j] as Block)) violations += 1
    }
  }
  return violations
}

export default function ResultView({
  solution,
  blocked = [],
  showGrid = true,
  allowRegistration = false
}: ResultViewProps): React.JSX.Element {
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState(false)

  if (!solution) {
    return (
      <div className="empty-state">
        <p className="muted">Chưa có phương án thời khóa biểu. Bấm “Tạo thời khóa biểu”.</p>
      </div>
    )
  }

  const violations = countViolations(solution, blocked)

  async function openRegistration(): Promise<void> {
    try {
      const result = await window.api.openRegistration()
      setActionError(!result.ok)
      setActionMessage(result.ok ? 'Đã mở trang đăng ký trong trình duyệt.' : (result.message ?? ''))
    } catch {
      setActionError(true)
      setActionMessage('Không mở được trang đăng ký.')
    }
  }

  function assignmentPayload(): ReceiptAssignmentPayload[] {
    if (!solution) return []
    return solution.assignments.map((assignment) => ({
      courseCode: assignment.courseCode,
      sectionId: assignment.sectionId,
      cohort: assignment.cohort,
      blocks: assignment.blocks,
      teacher: assignment.section.teacher
    }))
  }

  async function exportReceipt(format: 'csv' | 'text'): Promise<void> {
    if (!solution) return
    try {
      const result = await window.api.exportReceipt({ format, assignments: assignmentPayload() })
      setActionError(!result.ok)
      setActionMessage(
        result.ok ? `Đã lưu phiếu: ${result.path ?? ''}` : (result.message ?? 'Không xuất được phiếu.')
      )
    } catch {
      setActionError(true)
      setActionMessage('Không xuất được phiếu.')
    }
  }

  async function exportIcs(): Promise<void> {
    try {
      const result = await window.api.exportIcs({ assignments: assignmentPayload() })
      setActionError(!result.ok)
      setActionMessage(
        result.ok ? `Đã lưu .ics: ${result.path ?? ''}` : (result.message ?? 'Không xuất được .ics.')
      )
    } catch {
      setActionError(true)
      setActionMessage('Không xuất được .ics.')
    }
  }

  return (
    <div className="result-view">
      <h3>Thời khóa biểu tuần</h3>
      {violations > 0 && (
        <p className="notice error" role="alert">
          Phương án vi phạm ô bận/trùng lịch ({violations} ô). Hãy tạo phương án khác.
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
                {[...new Set(assignment.blocks.map((block) => block.room).filter(Boolean))].join(
                  ', '
                )}
              </td>
              <td>{assignment.section.teacher ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="toolbar">
        <button type="button" onClick={() => void exportReceipt('csv')}>
          Xuất phiếu CSV
        </button>
        <button type="button" onClick={() => void exportReceipt('text')}>
          Xuất phiếu text
        </button>
        <button type="button" onClick={() => void exportIcs()}>
          Xuất .ics
        </button>
        {allowRegistration && (
          <button type="button" onClick={() => void openRegistration()}>
            Mở trang đăng ký
          </button>
        )}
      </div>

      {actionMessage && (
        <p className={actionError ? 'notice error' : 'notice success'} role="status">
          {actionMessage}
        </p>
      )}
    </div>
  )
}
