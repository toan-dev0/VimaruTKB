import { useEffect, useState } from 'react'
import type { SemesterView } from '@shared/ipc'
import type { CourseStatus } from '@shared/types'

const STATUS_LABEL: Record<CourseStatus, string> = {
  passed: 'Đã đạt',
  notEligible: 'Không đủ ĐK',
  open: 'Chưa học'
}

export interface SemesterProps {
  onReauth?: () => void
}

export default function Semester({ onReauth }: SemesterProps): React.JSX.Element {
  const [view, setView] = useState<SemesterView>({ cache: null, stale: false })
  const [selected, setSelected] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    window.api
      ?.getSemester()
      .then((loaded) => {
        if (!alive) return
        setView(loaded)
        setSelected(loaded.cache?.semesters[0]?.name ?? '')
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setReady(true)
      })
    return () => {
      alive = false
    }
  }, [])

  const semesters = view.cache?.semesters ?? []
  const current = semesters.find((semester) => semester.name === selected) ?? semesters[0]

  async function refresh(): Promise<void> {
    setBusy(true)
    setError(null)
    try {
      const result = await window.api.refreshSemester()
      setView(result.view)
      if (result.view.cache) {
        const names = result.view.cache.semesters.map((s) => s.name)
        setSelected((prev) => (names.includes(prev) ? prev : (names[0] ?? '')))
      }
      if (!result.ok) setError(result.message ?? 'Không tải được dữ liệu.')
    } catch {
      setError('Không gọi được tiến trình chính. Dữ liệu cũ được giữ nguyên.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card wide" aria-labelledby="semester-title">
      <div className="section-head">
        <h2 id="semester-title">Dữ liệu kỳ học</h2>
        {ready && (
          <button type="button" onClick={refresh} disabled={busy}>
            {busy ? 'Đang tải…' : view.cache ? 'Làm mới' : 'Thử tải lại'}
          </button>
        )}
      </div>

      {error && (
        <div className="notice error" role="alert">
          <p>{error}</p>
          {onReauth && /phiên đăng nhập/i.test(error) && (
            <button type="button" onClick={onReauth}>
              Đăng nhập lại
            </button>
          )}
        </div>
      )}

      {view.stale && view.cache && (
        <p className="notice warn">
          Dữ liệu đã cũ (tải lúc {new Date(view.cache.fetchedAt).toLocaleString('vi-VN')}). Bấm “Làm
          mới” để cập nhật.
        </p>
      )}

      {!ready && <p className="muted">Đang đọc dữ liệu kỳ học…</p>}

      {ready && !view.cache && (
        <p className="muted">
          Chưa có dữ liệu kỳ học. Đăng nhập Vimaru rồi bấm “Tải dữ liệu” để đọc chương trình đào
          tạo.
        </p>
      )}

      {view.cache && current && (
        <>
          <div className="toolbar">
            <label htmlFor="semester-select">Học kỳ</label>
            <select
              id="semester-select"
              value={current.name}
              onChange={(event) => setSelected(event.target.value)}
            >
              {semesters.map((semester) => (
                <option key={semester.name} value={semester.name}>
                  {semester.name} ({semester.courses.length} môn)
                </option>
              ))}
            </select>
            <span className="muted">Mã đợt: {view.cache.regId}</span>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn</th>
                <th>Tín chỉ</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {current.courses.map((course) => (
                <tr
                  key={`${current.name}-${course.code}`}
                  className={course.status === 'open' ? '' : 'dimmed'}
                >
                  <td>{course.code}</td>
                  <td>{course.name}</td>
                  <td>{course.credits}</td>
                  <td>
                    <span className={`badge ${course.status}`}>{STATUS_LABEL[course.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}
