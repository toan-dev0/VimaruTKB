import { useState } from 'react'
import type { RegisterTarget } from '@shared/ipc'
import { overlaps, overlapsAny } from '@shared/time'
import type { Block } from '@shared/types'
import type { SectionChoice, Solution } from '@services/solver'
import TimetableGrid from './TimetableGrid'

interface DetailRow {
  key: string
  courseCode: string
  courseName: string
  sectionLabel: string
  blocks: Block[]
  teacher?: string
}

function detailRows(solution: Solution, courseNames: Record<string, string>): DetailRow[] {
  const rows: DetailRow[] = []
  for (const assignment of solution.assignments) {
    const section = assignment.section
    const components = section.components ?? []
    const chosen = components.filter(
      (component) => !component.cohort || component.cohort === assignment.cohort
    )
    const selected = chosen.length > 0 ? chosen : null
    if (!selected) {
      rows.push({
        key: `${assignment.courseCode}-${assignment.sectionId}`,
        courseCode: assignment.courseCode,
        courseName: courseNames[assignment.courseCode] ?? '',
        sectionLabel: `${assignment.sectionId}${assignment.cohort ? `.${assignment.cohort}` : ''}`,
        blocks: assignment.blocks,
        teacher: section.teacher
      })
      continue
    }
    for (const component of selected) {
      const componentBlocks = component.blocks.length > 0 ? component.blocks : assignment.blocks
      rows.push({
        key: `${assignment.courseCode}-${component.name}`,
        courseCode: assignment.courseCode,
        courseName: courseNames[assignment.courseCode] ?? '',
        sectionLabel: component.name,
        blocks: componentBlocks,
        teacher: component.teacher ?? section.teacher
      })
    }
  }
  return rows
}

export interface ResultDetailsProps {
  solution: Solution
  blocked?: Block[]
  showGrid?: boolean
  courseNames?: Record<string, string>
  title?: string
}

export interface ResultActionsProps {
  solution: Solution
  allowRegistration?: boolean
  accountId?: string
  courseNames?: Record<string, string>
}

export interface ResultViewProps {
  solution: Solution | null
  blocked?: Block[]
  showGrid?: boolean
  allowRegistration?: boolean
  courseNames?: Record<string, string>
}

function formatIsoDate(value?: string): string {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

function formatDateRange(blocks: Block[]): string {
  const seen = new Set<string>()
  const ranges: string[] = []
  for (const block of blocks) {
    if (!block.startDate) continue
    const range = block.endDate
      ? `Từ ${formatIsoDate(block.startDate)} đến ${formatIsoDate(block.endDate)}`
      : `Từ ${formatIsoDate(block.startDate)}`
    if (seen.has(range)) continue
    seen.add(range)
    ranges.push(range)
  }
  return ranges.join('; ')
}

function roomsOf(blocks: Block[]): string {
  return [...new Set(blocks.map((block) => block.room).filter(Boolean))].join(', ')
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

export function ResultDetails({
  solution,
  blocked = [],
  showGrid = true,
  courseNames = {},
  title = 'Thời khóa biểu tuần'
}: ResultDetailsProps): React.JSX.Element {
  const violations = countViolations(solution, blocked)
  const rows = detailRows(solution, courseNames)
  return (
    <div className="result-details">
      <h3>{title}</h3>
      {violations > 0 && (
        <p className="notice error" role="alert">
          Phương án vi phạm thời gian bận hoặc trùng lịch ({violations} ô). Vui lòng tạo phương án
          khác.
        </p>
      )}
      {showGrid && (
        <TimetableGrid
          blocked={blocked}
          placements={solution.assignments}
          courseNames={courseNames}
          readOnly
        />
      )}
      <table className="data-table result-table">
        <thead>
          <tr>
            <th>Mã môn học</th>
            <th>Tên môn học</th>
            <th>Mã lớp</th>
            <th>Thời gian</th>
            <th>Phòng</th>
            <th>Giảng viên</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <td>{row.courseCode}</td>
              <td>{row.courseName}</td>
              <td>{row.sectionLabel}</td>
              <td>{formatDateRange(row.blocks)}</td>
              <td>{roomsOf(row.blocks)}</td>
              <td>{row.teacher ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ResultActions({
  solution,
  allowRegistration = false,
  accountId,
  courseNames
}: ResultActionsProps): React.JSX.Element {
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [confirmTargets, setConfirmTargets] = useState<RegisterTarget[] | null>(null)

  async function openRegistration(): Promise<void> {
    setActionBusy(true)
    try {
      const result = await window.api.openRegistration(accountId)
      setActionError(!result.ok)
      setActionMessage(
        result.ok
          ? 'Đã mở trang đăng ký trong cửa sổ trình duyệt của ứng dụng.'
          : (result.message ?? '')
      )
    } catch {
      setActionError(true)
      setActionMessage('Không mở được trang đăng ký.')
    } finally {
      setActionBusy(false)
    }
  }

  function registrationTargets(): RegisterTarget[] {
    return solution.assignments.map((assignment) => ({
      courseCode: assignment.courseCode,
      courseName: courseNames?.[assignment.courseCode],
      sectionId: assignment.sectionId,
      cohort: assignment.cohort,
      components: assignment.section.components
        .filter((component) => !component.cohort || component.cohort === assignment.cohort)
        .map((component) => ({ sectionId: component.name, cohort: component.cohort }))
    }))
  }

  function prepareRegister(): void {
    if (!window.api.autoRegister) {
      setActionError(true)
      setActionMessage('Bản ứng dụng này không hỗ trợ đăng ký tự động.')
      return
    }
    setActionError(false)
    setActionMessage(null)
    setConfirmTargets(registrationTargets())
  }

  async function executeRegister(targets: RegisterTarget[]): Promise<void> {
    if (!window.api.autoRegister) return
    setActionBusy(true)
    try {
      const result = await window.api.autoRegister(accountId, targets)
      setActionError(!result.ok)
      const detail = result.results
        .map(
          (item) =>
            `${item.courseCode} (${item.sectionId}): ${item.ok ? 'đã bấm Đăng ký' : (item.message ?? 'lỗi')}`
        )
        .join(' · ')
      setActionMessage([result.message, detail].filter(Boolean).join(' '))
      setConfirmTargets(null)
    } catch {
      setActionError(true)
      setActionMessage('Không đăng ký được. Hãy thử lại hoặc đăng ký thủ công.')
    } finally {
      setActionBusy(false)
    }
  }

  async function exportReceipt(format: 'csv' | 'text'): Promise<void> {
    try {
      const result = await window.api.exportReceipt({ format, assignments: assignmentPayload() })
      setActionError(!result.ok)
      setActionMessage(
        result.ok
          ? `Đã lưu phiếu: ${result.path ?? ''}`
          : (result.message ?? 'Không xuất được phiếu.')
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
        result.ok
          ? `Đã lưu .ics: ${result.path ?? ''}`
          : (result.message ?? 'Không xuất được .ics.')
      )
    } catch {
      setActionError(true)
      setActionMessage('Không xuất được .ics.')
    }
  }

  function assignmentPayload(): Array<{
    courseCode: string
    sectionId: string
    cohort?: string
    blocks: Block[]
    teacher?: string
  }> {
    return solution.assignments.map((assignment) => ({
      courseCode: assignment.courseCode,
      sectionId: assignment.sectionId,
      cohort: assignment.cohort,
      blocks: assignment.blocks,
      teacher: assignment.section.teacher
    }))
  }

  return (
    <div className="result-actions">
      <div className="toolbar">
        <button
          type="button"
          onClick={() => void exportReceipt('csv')}
          title="Mở bằng Excel hoặc Google Sheets"
        >
          Xuất phiếu Excel (CSV)
        </button>
        <button
          type="button"
          onClick={() => void exportReceipt('text')}
          title="Dễ dán vào tin nhắn hoặc ghi chú"
        >
          Xuất phiếu dạng văn bản
        </button>
        <button
          type="button"
          onClick={() => void exportIcs()}
          title="Thêm vào Google Calendar hoặc Apple Calendar"
        >
          Xuất lịch (.ics)
        </button>
        {allowRegistration && (
          <>
            <button type="button" onClick={prepareRegister} disabled={actionBusy}>
              Đăng ký
            </button>
            <button type="button" onClick={() => void openRegistration()} disabled={actionBusy}>
              Mở trang đăng ký Vimaru
            </button>
          </>
        )}
      </div>
      {confirmTargets && (
        <div className="notice warn" role="alertdialog" aria-label="Xác nhận đăng ký">
          <p>Xác nhận để app bấm Đăng ký cho {confirmTargets.length} lớp:</p>
          <ul>
            {confirmTargets.map((target) => (
              <li key={`${target.courseCode}-${target.sectionId}-${target.cohort ?? ''}`}>
                {courseNames?.[target.courseCode] ?? target.courseCode} – {target.sectionId}
                {target.cohort ? ` (${target.cohort})` : ''}
              </li>
            ))}
          </ul>
          <div className="toolbar">
            <button
              type="button"
              onClick={() => void executeRegister(confirmTargets)}
              disabled={actionBusy}
            >
              {actionBusy ? 'Đang đăng ký…' : 'Xác nhận đăng ký'}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setConfirmTargets(null)}
              disabled={actionBusy}
            >
              Huỷ
            </button>
          </div>
        </div>
      )}
      {actionMessage && (
        <p className={actionError ? 'notice error' : 'notice success'} role="status">
          {actionMessage}
        </p>
      )}
    </div>
  )
}

export interface AlternativesPanelProps {
  solution: Solution
  courseNames?: Record<string, string>
  alternatives: Record<string, SectionChoice[]>
  busy?: boolean
  error?: string | null
  onChoose: (courseCode: string, choice: SectionChoice) => void
}

export function AlternativesPanel({
  solution,
  courseNames = {},
  alternatives,
  busy = false,
  error = null,
  onChoose
}: AlternativesPanelProps): React.JSX.Element | null {
  const rows = solution.assignments.filter(
    (assignment) => (alternatives[assignment.courseCode]?.length ?? 0) > 1
  )
  if (rows.length === 0 && !busy && !error) return null

  return (
    <section className="alternatives-panel" aria-labelledby="alternatives-title">
      <h3 id="alternatives-title">Đổi lớp cùng khung giờ</h3>
      <p className="muted small">
        Các lớp dưới đây giữ nguyên thời gian học; chọn một lớp khác nếu muốn đổi giảng viên hoặc
        phòng.
      </p>
      {busy && <p className="muted small">Đang tải các lớp thay thế…</p>}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {rows.map((assignment) => {
        const options = alternatives[assignment.courseCode] ?? []
        const current = `${assignment.sectionId}#${assignment.cohort ?? ''}`
        return (
          <div key={assignment.courseCode} className="alternative-course">
            <div className="alternative-title">
              {courseNames[assignment.courseCode] ?? assignment.courseCode}
            </div>
            <div className="alternative-options">
              {options.map((choice) => {
                const key = `${choice.sectionId}#${choice.cohort ?? ''}`
                const rooms = [
                  ...new Set(choice.blocks.map((block) => block.room).filter(Boolean))
                ].join(', ')
                return (
                  <button
                    key={key}
                    type="button"
                    className={`alternative-option ${key === current ? 'selected' : ''}`}
                    aria-pressed={key === current}
                    onClick={() => onChoose(assignment.courseCode, choice)}
                  >
                    <strong>
                      {choice.sectionId}
                      {choice.cohort ? `.${choice.cohort}` : ''}
                    </strong>
                    <span>{choice.teacher ?? 'Chưa rõ giảng viên'}</span>
                    {rooms && <span>{rooms}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </section>
  )
}

export default function ResultView({
  solution,
  blocked = [],
  showGrid = true,
  allowRegistration = false,
  courseNames = {}
}: ResultViewProps): React.JSX.Element {
  if (!solution) {
    return (
      <div className="empty-state">
        <p className="muted">
          Chưa có phương án thời khóa biểu. Vui lòng nhấn “Tạo thời khóa biểu”.
        </p>
      </div>
    )
  }

  return (
    <div className="result-view">
      <ResultDetails
        solution={solution}
        blocked={blocked}
        showGrid={showGrid}
        courseNames={courseNames}
      />
      <ResultActions
        solution={solution}
        allowRegistration={allowRegistration}
        courseNames={courseNames}
      />
    </div>
  )
}
