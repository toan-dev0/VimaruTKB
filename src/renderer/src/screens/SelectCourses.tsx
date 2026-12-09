import { useEffect, useMemo, useRef, useState } from 'react'
import type { SemesterView } from '@shared/ipc'
import type { Course, CourseStatus } from '@shared/types'
import {
  defaultSelectedForSemester,
  groupOf,
  isSelectable,
  SPORTS_GROUP,
  toggleCourseSelection
} from '../selection'

const STATUS_LABEL: Record<CourseStatus, string> = {
  passed: 'Đã đạt',
  notEligible: 'Không đủ điều kiện',
  open: 'Chưa học'
}

export interface SelectCoursesProps {
  selected: string[]
  onChange: (codes: string[]) => void
}

export default function SelectCourses({
  selected,
  onChange
}: SelectCoursesProps): React.JSX.Element {
  const [view, setView] = useState<SemesterView>({ cache: null, stale: false })
  const [semesterName, setSemesterName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const previousSemester = useRef<string | null>(null)

  useEffect(() => {
    let alive = true
    window.api
      ?.getSemester()
      .then((loaded) => {
        if (!alive) return
        setView(loaded)
        setSemesterName(loaded.cache?.semesters[0]?.name ?? '')
      })
      .catch(() => setError('Không đọc được dữ liệu học kỳ.'))
    return () => {
      alive = false
    }
  }, [])

  const semesters = view.cache?.semesters ?? []
  const semester = semesters.find((item) => item.name === semesterName) ?? semesters[0]
  const courses: Course[] = semester?.courses ?? []

  useEffect(() => {
    if (!semester) return
    if (previousSemester.current && previousSemester.current !== semester.name) {
      onChange(defaultSelectedForSemester(semester))
    }
    previousSemester.current = semester.name
  }, [semester, onChange])

  const selectedSet = useMemo(() => new Set(selected), [selected])
  const selectedCount = courses.filter((course) => selectedSet.has(course.code)).length
  const sportsSelected = courses.filter(
    (course) => groupOf(course) === SPORTS_GROUP && selectedSet.has(course.code)
  )

  function toggle(course: Course): void {
    onChange(toggleCourseSelection(course, selected, courses))
  }

  return (
    <section className="card wide" aria-labelledby="select-title">
      <div className="section-head">
        <h2 id="select-title">Chọn môn đăng ký</h2>
        <span className="muted">Đã chọn {selectedCount} môn học</span>
      </div>

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {!view.cache && !error && (
        <p className="muted">Chưa có dữ liệu học kỳ. Vui lòng mở tab “Môn học của tôi”.</p>
      )}

      <p className="muted">
        Tích các môn bạn muốn xếp lịch. Môn đã đạt hoặc không đủ điều kiện sẽ bị khoá; môn thể thao
        chỉ chọn một.
      </p>

      {semesters.length > 0 && (
        <div className="toolbar">
          <label htmlFor="select-semester">Học kỳ</label>
          <select
            id="select-semester"
            value={semester?.name ?? ''}
            onChange={(event) => setSemesterName(event.target.value)}
          >
            {semesters.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
          {sportsSelected.length > 0 && (
            <span className="muted">Thể thao: {sportsSelected[0]?.name}</span>
          )}
        </div>
      )}

      <ul className="course-list">
        {courses.map((course) => {
          const selectable = isSelectable(course)
          const isSport = groupOf(course) === SPORTS_GROUP
          return (
            <li key={course.code} className={selectable ? '' : 'locked'}>
              <label>
                <input
                  type="checkbox"
                  checked={selectedSet.has(course.code)}
                  disabled={!selectable}
                  onChange={() => toggle(course)}
                  aria-label={`Chọn môn ${course.name}`}
                />
                <span className="course-code">{course.code}</span>
                <span className="course-name">{course.name}</span>
                <span className="course-credits">{course.credits} TC</span>
                {isSport && <span className="badge open">Thể thao (chọn 1 môn)</span>}
                <span className={`badge ${course.status}`}>{STATUS_LABEL[course.status]}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
