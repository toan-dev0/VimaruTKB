import { getTeacherPreference } from '@shared/teacherPrefs'
import type { TeacherPreferences } from '@shared/types'

export interface TeacherPanelProps {
  courses: string[]
  courseNames: Record<string, string>
  options: Record<string, string[]>
  preferences: TeacherPreferences
  busy?: boolean
  loaded?: boolean
  error?: string | null
  onToggle: (courseCode: string, teacher: string) => void
}

export default function TeacherPanel({
  courses,
  courseNames,
  options,
  preferences,
  busy = false,
  loaded = false,
  error = null,
  onToggle
}: TeacherPanelProps): React.JSX.Element {
  const count = Object.values(preferences).reduce(
    (total, item) => total + item.prefer.length + item.avoid.length,
    0
  )

  return (
    <details className="teacher-panel">
      <summary>
        <span>Chọn giảng viên (không bắt buộc)</span>
        {count > 0 && <span className="badge open">Đã chọn {count}</span>}
      </summary>
      <p className="muted small">
        Nhấn tên giảng viên để chuyển trạng thái: mong muốn → không mong muốn → bỏ chọn. Giảng viên
        bị loại trừ sẽ không được xếp nếu còn lớp khác.
      </p>
      {busy && <p className="muted small">Đang tải danh sách giảng viên…</p>}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <div className="teacher-courses">
        {courses.map((code) => {
          const teachers = options[code] ?? []
          if (teachers.length === 0) {
            if (!loaded || busy) return null
            return (
              <div key={code} className="teacher-course">
                <div className="teacher-course-title">{courseNames[code] ?? code}</div>
                <p className="muted small">
                  Môn này chưa có lớp hoặc chưa có giảng viên trong đợt đăng ký này.
                </p>
              </div>
            )
          }
          const preference = getTeacherPreference(preferences, code)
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
                      onClick={() => onToggle(code, teacher)}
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
  )
}
