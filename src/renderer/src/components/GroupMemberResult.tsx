import { useEffect, useRef, useState } from 'react'
import TimetableGrid from './TimetableGrid'
import { AlternativesPanel, ResultActions, ResultDetails } from './ResultView'
import { captureElementImage } from '../capture'
import type { Block, TeacherPreferences } from '@shared/types'
import type { SectionChoice, Solution } from '@services/solver'

export interface GroupMemberResultProps {
  name: string
  solution: Solution
  blocked: Block[]
  courseNames: Record<string, string>
  semesterName?: string
  generatedAt: string
  teacherPreferences: TeacherPreferences
  allowRegistration?: boolean
  accountId?: string
  defaultOpen?: boolean
  onChooseAlternative: (courseCode: string, choice: SectionChoice) => void
}

export default function GroupMemberResult({
  name,
  solution,
  blocked,
  courseNames,
  semesterName,
  generatedAt,
  teacherPreferences,
  allowRegistration = false,
  accountId,
  defaultOpen = false,
  onChooseAlternative
}: GroupMemberResultProps): React.JSX.Element {
  const gridRef = useRef<HTMLDivElement | null>(null)
  const [capturingImage, setCapturingImage] = useState(false)
  const [imageNotice, setImageNotice] = useState<{ ok: boolean; message: string } | null>(null)
  const [alternatives, setAlternatives] = useState<Record<string, SectionChoice[]>>({})
  const [alternativesBusy, setAlternativesBusy] = useState(false)
  const [alternativesError, setAlternativesError] = useState<string | null>(null)

  useEffect(() => {
    const api = window.api
    if (!api) return
    let alive = true
    setAlternativesBusy(true)
    setAlternativesError(null)
    api
      .getSectionAlternatives({
        courses: solution.assignments.map((assignment) => assignment.courseCode),
        blocked,
        teacherPreferences,
        assignments: solution.assignments.map((assignment) => ({
          courseCode: assignment.courseCode,
          sectionId: assignment.sectionId,
          cohort: assignment.cohort
        }))
      })
      .then((result) => {
        if (!alive) return
        if (!result.ok) {
          setAlternativesError(result.message ?? 'Không tải được các lớp thay thế.')
          return
        }
        setAlternatives(result.options)
      })
      .catch(() => {
        if (alive) setAlternativesError('Không tải được các lớp thay thế.')
      })
      .finally(() => {
        if (alive) setAlternativesBusy(false)
      })
    return () => {
      alive = false
    }
  }, [solution, blocked, teacherPreferences])

  async function exportImage(): Promise<void> {
    const element = gridRef.current
    if (!element) {
      setImageNotice({ ok: false, message: 'Không tìm thấy vùng thời khóa biểu để xuất ảnh.' })
      return
    }
    setCapturingImage(true)
    try {
      const result = await captureElementImage(element)
      setImageNotice({
        ok: result.ok,
        message: result.ok ? `Đã lưu ảnh: ${result.path ?? ''}` : (result.message ?? '')
      })
    } catch {
      setImageNotice({ ok: false, message: 'Không xuất được ảnh thời khóa biểu.' })
    } finally {
      setCapturingImage(false)
    }
  }

  return (
    <details className="account-card member-result" open={defaultOpen}>
      <summary>Thời khóa biểu của {name}</summary>
      <div className="toolbar">
        <button type="button" onClick={() => void exportImage()} disabled={capturingImage}>
          Xuất ảnh thời khóa biểu
        </button>
      </div>
      {imageNotice && (
        <p className={imageNotice.ok ? 'notice success' : 'notice error'} role="status">
          {imageNotice.message}
        </p>
      )}
      <div ref={gridRef} className="capture-area">
        <header className="export-head">
          <div>
            <h3>Thời khóa biểu tuần</h3>
            <p className="export-subtitle">
              VIMARU TKB · {name}
              {semesterName ? ` · ${semesterName}` : ''}
            </p>
          </div>
          <span className="export-date">Ngày tạo: {generatedAt}</span>
        </header>
        <TimetableGrid
          blocked={capturingImage ? [] : blocked}
          placements={solution.assignments}
          courseNames={courseNames}
          readOnly
        />
        <ResultDetails
          solution={solution}
          blocked={capturingImage ? [] : blocked}
          showGrid={false}
          courseNames={courseNames}
          title="Thông tin lớp học"
        />
        <footer className="export-foot">
          <span>Tạo bởi VIMARU TKB</span>
          <span>
            Thời khóa biểu chỉ mang tính gợi ý; bấm Đăng ký để app đăng ký sau khi bạn xác nhận.
          </span>
        </footer>
      </div>
      <AlternativesPanel
        solution={solution}
        courseNames={courseNames}
        alternatives={alternatives}
        busy={alternativesBusy}
        error={alternativesError}
        onChoose={onChooseAlternative}
      />
      <ResultActions
        solution={solution}
        allowRegistration={allowRegistration}
        accountId={accountId}
        courseNames={courseNames}
      />
    </details>
  )
}
