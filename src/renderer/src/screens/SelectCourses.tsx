import { useEffect, useMemo, useState } from 'react'
import type { SemesterView } from '@shared/ipc'
import type { Course, CourseKind, CourseStatus } from '@shared/types'
import { groupOf, isSelectable, SPORTS_GROUP, toggleCourseSelection } from '../selection'

const STATUS_LABEL: Record<CourseStatus, string> = {
  passed: 'Đã đạt',
  notEligible: 'Không đủ điều kiện',
  open: 'Chưa học'
}

const KIND_LABEL: Record<CourseKind, string> = {
  required: 'Bắt buộc',
  elective: 'Tự chọn'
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

  const semesters = useMemo(() => view.cache?.semesters ?? [], [view.cache])
  const semester = semesters.find((item) => item.name === semesterName) ?? semesters[0]
  const courses: Course[] = semester?.courses ?? []
  const allCourses = useMemo(() => semesters.flatMap((item) => item.courses), [semesters])
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const selectedDetails = useMemo(() => {
    const byCode = new Map<string, { course: Course; semesterNames: Set<string> }>()
    for (const item of semesters) {
      for (const course of item.courses) {
        if (!selectedSet.has(course.code)) continue
        const entry = byCode.get(course.code) ?? { course, semesterNames: new Set<string>() }
        entry.semesterNames.add(item.name)
        byCode.set(course.code, entry)
      }
    }
    return [...byCode.values()].sort((a, b) => a.course.name.localeCompare(b.course.name, 'vi'))
  }, [semesters, selectedSet])

  const requiredCourses = courses.filter((course) => course.kind === 'required')
  const electiveCourses = courses.filter((course) => course.kind === 'elective')
  const uncheckedRequired = courses.filter(
    (course) => course.kind === 'required' && isSelectable(course) && !selectedSet.has(course.code)
  )

  const sportsSelected = useMemo(() => {
    const byCode = new Map<string, Course>()
    for (const course of allCourses) {
      if (groupOf(course) === SPORTS_GROUP && selectedSet.has(course.code)) {
        byCode.set(course.code, course)
      }
    }
    return [...byCode.values()]
  }, [allCourses, selectedSet])

  function toggle(course: Course): void {
    onChange(toggleCourseSelection(course, selected, allCourses))
  }

  function remove(code: string): void {
    onChange(selected.filter((item) => item !== code))
  }

  function clearAll(): void {
    onChange([])
  }

  function selectRequired(): void {
    const codes = requiredCourses.filter(isSelectable).map((course) => course.code)
    onChange([...new Set([...selected, ...codes])])
  }

  function renderCourse(course: Course): React.JSX.Element {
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
          {course.kind === 'elective' && (
            <span className="badge elective">{KIND_LABEL.elective}</span>
          )}
          {isSport && <span className="badge open">Thể thao (chọn 1 môn)</span>}
          <span className={`badge ${course.status}`}>{STATUS_LABEL[course.status]}</span>
        </label>
      </li>
    )
  }

  return (
    <section className="card wide" aria-labelledby="select-title">
      <div className="section-head">
        <h2 id="select-title">Chọn môn đăng ký</h2>
        <span className="muted">Đã chọn {selectedDetails.length} môn học</span>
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
        Bạn có thể chọn môn từ nhiều học kỳ; lựa chọn được giữ khi chuyển kỳ. Mặc định chỉ chọn sẵn
        môn bắt buộc; môn tự chọn để trống để bạn tự chọn. Môn đã đạt hoặc không đủ điều kiện sẽ bị
        khoá; môn thể thao chỉ chọn một.
      </p>

      {selectedDetails.length > 0 && (
        <section className="selected-courses" aria-labelledby="selected-title">
          <div className="section-head">
            <h3 id="selected-title">Môn đã chọn ({selectedDetails.length})</h3>
            <button type="button" className="link-button" onClick={clearAll}>
              Bỏ tất cả
            </button>
          </div>
          <div className="selected-chips">
            {selectedDetails.map(({ course, semesterNames }) => (
              <span key={course.code} className="selected-chip">
                <span>
                  <strong>{course.name}</strong>
                  <span className="selected-semester">
                    {KIND_LABEL[course.kind]} ·{' '}
                    {semesterNames.size > 0 ? [...semesterNames].join(', ') : course.semester}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Bỏ chọn ${course.name}`}
                  onClick={() => remove(course.code)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {semesters.length > 0 && (
        <>
          <div className="semester-tabs" role="tablist" aria-label="Chọn học kỳ">
            {semesters.map((item) => {
              const count = item.courses.filter((course) => selectedSet.has(course.code)).length
              const active = item.name === semester?.name
              return (
                <button
                  key={item.name}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`semester-tab ${active ? 'active' : ''}`}
                  onClick={() => setSemesterName(item.name)}
                >
                  <span>{item.name}</span>
                  <span className="semester-tab-count">
                    {count > 0 ? `Đã chọn ${count}` : `${item.courses.length} môn`}
                  </span>
                </button>
              )
            })}
          </div>
          {sportsSelected.length > 0 && (
            <p className="muted small">Thể thao đã chọn: {sportsSelected[0]?.name}</p>
          )}
        </>
      )}

      {uncheckedRequired.length > 0 && (
        <p className="notice warn">
          Bạn đang bỏ {uncheckedRequired.length} môn bắt buộc của kỳ này.{' '}
          <button type="button" className="link-button" onClick={selectRequired}>
            Chọn môn bắt buộc
          </button>
        </p>
      )}

      {requiredCourses.length > 0 && (
        <section className="course-group" aria-labelledby="required-courses-title">
          <h3 id="required-courses-title">Môn bắt buộc ({requiredCourses.length})</h3>
          <ul className="course-list">{requiredCourses.map(renderCourse)}</ul>
        </section>
      )}

      {electiveCourses.length > 0 && (
        <section className="course-group" aria-labelledby="elective-courses-title">
          <h3 id="elective-courses-title">Môn tự chọn ({electiveCourses.length})</h3>
          <ul className="course-list">{electiveCourses.map(renderCourse)}</ul>
        </section>
      )}
    </section>
  )
}
