import { useEffect, useRef, useState } from 'react'
import TimetableGrid from '../components/TimetableGrid'
import { AlternativesPanel, ResultActions, ResultDetails } from '../components/ResultView'
import PlanGallery from '../components/PlanGallery'
import type { Block, TeacherPreferences } from '@shared/types'
import { getTeacherPreference, toggleTeacherState } from '@shared/teacherPrefs'
import type { SectionChoice, SolveResult } from '@services/solver'

export interface PlannerProps {
  selectedCourses?: string[]
  onDonationPrompt?: () => void
}

export default function Planner({
  selectedCourses = [],
  onDonationPrompt
}: PlannerProps): React.JSX.Element {
  const [blocked, setBlocked] = useState<Block[]>([])
  const [result, setResult] = useState<SolveResult | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [regId, setRegId] = useState<string | null>(null)
  const [courseNames, setCourseNames] = useState<Record<string, string>>({})
  const [courseSemesters, setCourseSemesters] = useState<Record<string, string[]>>({})
  const [teacherOptions, setTeacherOptions] = useState<Record<string, string[]>>({})
  const [teacherPrefs, setTeacherPrefs] = useState<TeacherPreferences>({})
  const [teacherBusy, setTeacherBusy] = useState(false)
  const [teacherLoaded, setTeacherLoaded] = useState(false)
  const [teacherError, setTeacherError] = useState<string | null>(null)
  const [alternatives, setAlternatives] = useState<Record<string, SectionChoice[]>>({})
  const [alternativesBusy, setAlternativesBusy] = useState(false)
  const [alternativesError, setAlternativesError] = useState<string | null>(null)
  const [imageNotice, setImageNotice] = useState<string | null>(null)
  const [capturingImage, setCapturingImage] = useState(false)
  const [generatedAt] = useState(() => new Date().toLocaleDateString('vi-VN'))
  const gridRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let alive = true
    window.api
      ?.getBlocked()
      .then((cells) => {
        if (alive) setBlocked(cells)
      })
      .catch(() => undefined)
    window.api
      ?.getSemester()
      .then((view) => {
        if (!alive) return
        setRegId(view.cache?.regId ?? null)
        const names: Record<string, string> = {}
        const semesterMap: Record<string, string[]> = {}
        for (const semester of view.cache?.semesters ?? []) {
          for (const course of semester.courses) {
            names[course.code] = course.name
            semesterMap[course.code] = [...(semesterMap[course.code] ?? []), semester.name]
          }
        }
        setCourseNames(names)
        setCourseSemesters(semesterMap)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  const selectedSemesterNames = [
    ...new Set(selectedCourses.flatMap((code) => courseSemesters[code] ?? []))
  ]
  const selectedKey = selectedCourses.join('|')

  useEffect(() => {
    const codes = selectedKey ? selectedKey.split('|') : []
    setTeacherPrefs((prev) => {
      const next: TeacherPreferences = {}
      for (const code of codes) {
        if (prev[code]) next[code] = prev[code]
      }
      return next
    })
    setTeacherError(null)
    setTeacherLoaded(false)
    if (codes.length === 0) {
      setTeacherOptions({})
      return
    }
    const api = window.api
    if (!api) return
    let alive = true
    setTeacherBusy(true)
    api
      .getTeacherOptions(codes)
      .then((result) => {
        if (!alive) return
        if (!result.ok) {
          setTeacherError(result.message ?? 'Không tải được danh sách giảng viên.')
          return
        }
        setTeacherOptions(result.options)
        setTeacherLoaded(true)
      })
      .catch(() => {
        if (alive) setTeacherError('Không kết nối được với ứng dụng để tải danh sách giảng viên.')
      })
      .finally(() => {
        if (alive) setTeacherBusy(false)
      })
    return () => {
      alive = false
    }
  }, [selectedKey])

  function persist(cells: Block[]): void {
    setBlocked(cells)
    void window.api?.saveBlocked(cells)
  }

  function toggle(day: number, period: number): void {
    const exists = blocked.some((cell) => cell.day === day && cell.periods.includes(period))
    if (exists) {
      persist(blocked.filter((cell) => !(cell.day === day && cell.periods.includes(period))))
    } else {
      persist([...blocked, { day, periods: [period] }])
    }
  }

  function clearAll(): void {
    persist([])
  }

  async function exportImage(): Promise<void> {
    const element = gridRef.current
    if (!element) {
      setImageNotice('Không tìm thấy vùng thời khóa biểu để xuất ảnh.')
      return
    }
    setCapturingImage(true)
    try {
      await new Promise<void>((resolve) => {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        } else {
          setTimeout(resolve, 0)
        }
      })
      const rect = element.getBoundingClientRect()
      const result = await window.api.exportImage({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        scrollX: window.scrollX,
        scrollY: window.scrollY
      })
      setImageNotice(result.ok ? `Đã lưu ảnh: ${result.path ?? ''}` : (result.message ?? ''))
    } catch {
      setImageNotice('Không xuất được ảnh thời khóa biểu.')
    } finally {
      setCapturingImage(false)
    }
  }

  async function requestPlan(): Promise<boolean> {
    setBusy(true)
    setError(null)
    try {
      const response = await window.api.runSolver({
        courses: selectedCourses,
        blocked,
        distinctLayouts: true,
        teacherPreferences: teacherPrefs
      })
      const nextResult = response.result
      if (!response.ok || !nextResult) {
        setError(response.message ?? 'Không tạo được thời khóa biểu.')
        setResult(null)
        return false
      }
      if (nextResult.solutions.length === 0) {
        setError(nextResult.reason ?? 'Không tìm được thời khóa biểu hợp lệ.')
        setResult(nextResult)
        return false
      }
      setResult(nextResult)
      return true
    } catch {
      setError('Không kết nối được với ứng dụng để tạo thời khóa biểu.')
      setResult(null)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function generate(): Promise<void> {
    if (selectedCourses.length === 0) {
      setError('Chưa chọn môn. Vui lòng chọn môn ở tab “Chọn môn đăng ký”.')
      return
    }
    setSelectedIndex(0)
    const created = await requestPlan()
    if (!created) return
    try {
      const donate = await window.api.recordDonationGeneration()
      if (donate.shouldNotify) onDonationPrompt?.()
    } catch {
      // Không ảnh hưởng đến việc tạo thời khóa biểu.
    }
  }

  const solution = result?.solutions[selectedIndex] ?? result?.solutions[0] ?? null
  const blockedSignature = JSON.stringify(blocked)
  const teacherSignature = JSON.stringify(teacherPrefs)
  const selectedCoursesRef = useRef(selectedCourses)
  const blockedRef = useRef(blocked)
  const teacherPrefsRef = useRef(teacherPrefs)
  selectedCoursesRef.current = selectedCourses
  blockedRef.current = blocked
  teacherPrefsRef.current = teacherPrefs

  useEffect(() => {
    if (!solution) {
      setAlternatives({})
      setAlternativesError(null)
      return
    }
    const api = window.api
    if (!api) return
    let alive = true
    setAlternativesBusy(true)
    setAlternativesError(null)
    api
      .getSectionAlternatives({
        courses: selectedCoursesRef.current,
        blocked: blockedRef.current,
        teacherPreferences: teacherPrefsRef.current,
        assignments: solution.assignments.map((assignment) => ({
          courseCode: assignment.courseCode,
          sectionId: assignment.sectionId,
          cohort: assignment.cohort
        }))
      })
      .then((response) => {
        if (!alive) return
        if (!response.ok) {
          setAlternatives({})
          setAlternativesError(response.message ?? 'Không tải được các lớp thay thế.')
          return
        }
        setAlternatives(response.options)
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
  }, [solution, selectedKey, blockedSignature, teacherSignature])

  function chooseAlternative(courseCode: string, choice: SectionChoice): void {
    setResult((previous) => {
      if (!previous) return previous
      const current = previous.solutions[selectedIndex]
      if (!current) return previous
      const assignments = current.assignments.map((assignment) =>
        assignment.courseCode === courseCode
          ? {
              ...assignment,
              sectionId: choice.sectionId,
              cohort: choice.cohort,
              section: choice.section,
              blocks: choice.blocks
            }
          : assignment
      )
      const solutions = [...previous.solutions]
      solutions[selectedIndex] = { ...current, assignments }
      return { ...previous, solutions }
    })
  }

  return (
    <section className="card wide" aria-labelledby="planner-title">
      <div className="section-head">
        <h2 id="planner-title">Xếp thời khóa biểu</h2>
        <span className="muted">Đã chọn {selectedCourses.length} môn học</span>
      </div>
      {selectedSemesterNames.length > 1 && (
        <p className="muted small">
          Bạn đang chọn môn từ {selectedSemesterNames.length} học kỳ:{' '}
          {selectedSemesterNames.join(', ')}.
        </p>
      )}
      <div className="guide-box">
        <strong>Cách xếp lịch:</strong>
        <ol>
          <li>Nhấn vào ô (thứ/tiết) để đánh dấu thời gian bận hoặc không muốn học.</li>
          <li>Chọn giảng viên mong muốn/không mong muốn nếu có yêu cầu.</li>
          <li>
            Nhấn “Tạo thời khóa biểu”. Ứng dụng sinh tất cả khung giờ; chọn khung giờ khác bên dưới
            nếu chưa hài lòng.
          </li>
        </ol>
      </div>
      <p className="muted small">
        Quy tắc tòa: trong mỗi buổi sáng/chiều, các môn không thể chất phải cùng một tòa A/B/C; lớp
        thể chất được phép đi cùng tòa A hoặc C.
      </p>

      <details className="teacher-panel">
        <summary>Chọn giảng viên (không bắt buộc)</summary>
        <p className="muted small">
          Nhấn tên giảng viên để chuyển trạng thái: mong muốn → không mong muốn → bỏ chọn. Giảng
          viên bị loại trừ sẽ không được xếp nếu còn lớp khác.
        </p>
        {teacherBusy && <p className="muted small">Đang tải danh sách giảng viên…</p>}
        {teacherError && (
          <p className="notice error" role="alert">
            {teacherError}
          </p>
        )}
        <div className="teacher-courses">
          {selectedCourses.map((code) => {
            const teachers = teacherOptions[code] ?? []
            if (teachers.length === 0) {
              if (!teacherLoaded || teacherBusy) return null
              return (
                <div key={code} className="teacher-course">
                  <div className="teacher-course-title">{courseNames[code] ?? code}</div>
                  <p className="muted small">
                    Môn này chưa có lớp hoặc chưa có giảng viên trong đợt đăng ký này.
                  </p>
                </div>
              )
            }
            const preference = getTeacherPreference(teacherPrefs, code)
            return (
              <div key={code} className="teacher-course">
                <div className="teacher-course-title">{courseNames[code] ?? code}</div>
                <div className="teacher-chips">
                  {teachers.map((teacher) => {
                    const state = preference.prefer.includes(teacher)
                      ? 'prefer'
                      : preference.avoid.includes(teacher)
                        ? 'avoid'
                        : ''
                    return (
                      <button
                        key={teacher}
                        type="button"
                        className={`teacher-chip ${state}`}
                        title={
                          state === 'prefer'
                            ? 'Đang chọn – nhấn để chuyển sang không mong muốn'
                            : state === 'avoid'
                              ? 'Đang không mong muốn – nhấn để bỏ chọn'
                              : 'Nhấn để chọn mong muốn'
                        }
                        onClick={() =>
                          setTeacherPrefs((prev) => toggleTeacherState(prev, code, teacher))
                        }
                      >
                        {teacher}
                        {state === 'prefer' ? ' ✓' : state === 'avoid' ? ' ✕' : ''}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </details>

      <div className="toolbar">
        <button type="button" onClick={generate} disabled={busy}>
          {busy ? 'Đang tạo…' : 'Tạo thời khóa biểu'}
        </button>
        <button
          type="button"
          onClick={() => void exportImage()}
          disabled={!solution || capturingImage}
          title={
            solution ? 'Ảnh gồm thời khóa biểu và bảng chi tiết' : 'Hãy tạo thời khóa biểu trước'
          }
        >
          Xuất ảnh thời khóa biểu
        </button>
        <button type="button" onClick={clearAll}>
          Xoá tất cả thời gian bận
        </button>
      </div>

      {error && (
        <div className="notice error" role="alert">
          <p>{error}</p>
          {result?.suggestions && result.suggestions.length > 0 && (
            <ul>
              {result.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {imageNotice && (
        <p className="notice success" role="status">
          {imageNotice}
        </p>
      )}

      {result && (
        <PlanGallery
          solutions={result.solutions}
          selectedIndex={selectedIndex}
          onSelect={setSelectedIndex}
        />
      )}

      <div ref={gridRef} className="capture-area">
        <header className="export-head">
          <div>
            <h3>Thời khóa biểu tuần</h3>
            <p className="export-subtitle">
              VIMARU TKB · {selectedCourses.length} môn học
              {selectedSemesterNames.length > 0 ? ` · ${selectedSemesterNames.join(' · ')}` : ''}
            </p>
          </div>
          <span className="export-date">Ngày tạo: {generatedAt}</span>
        </header>
        <TimetableGrid
          blocked={capturingImage ? [] : blocked}
          placements={solution?.assignments ?? []}
          courseNames={courseNames}
          onToggle={toggle}
        />
        {solution && (
          <ResultDetails
            solution={solution}
            blocked={capturingImage ? [] : blocked}
            showGrid={false}
            courseNames={courseNames}
            title="Thông tin lớp học"
          />
        )}
        <footer className="export-foot">
          <span>Tạo bởi VIMARU TKB</span>
          <span>Thời khóa biểu chỉ mang tính gợi ý, bạn tự đăng ký trên Vimaru.</span>
        </footer>
      </div>

      {solution && (
        <AlternativesPanel
          solution={solution}
          courseNames={courseNames}
          alternatives={alternatives}
          busy={alternativesBusy}
          error={alternativesError}
          onChoose={chooseAlternative}
        />
      )}

      {solution && <ResultActions solution={solution} allowRegistration={Boolean(regId)} />}
    </section>
  )
}
