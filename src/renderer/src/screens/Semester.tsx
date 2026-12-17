import { useEffect, useState } from 'react'
import type { SemesterView } from '@shared/ipc'
import type { CourseKind, CourseStatus } from '@shared/types'

const STATUS_LABEL: Record<CourseStatus, string> = {
  passed: 'Đã đạt',
  notEligible: 'Không đủ điều kiện',
  open: 'Chưa học'
}

const KIND_LABEL: Record<CourseKind, string> = {
  required: 'Bắt buộc',
  elective: 'Tự chọn'
}

type KindFilter = 'all' | CourseKind

export interface SemesterProps {
  onReauth?: () => void
  onRefreshed?: (view: SemesterView) => void
  onRefreshRequest?: () => Promise<void> | void
  reloadKey?: number
}

export default function Semester({
  onReauth,
  onRefreshed,
  onRefreshRequest,
  reloadKey = 0
}: SemesterProps): React.JSX.Element {
  const [view, setView] = useState<SemesterView>({ cache: null, stale: false })
  const [selected, setSelected] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')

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
  }, [reloadKey])

  const semesters = view.cache?.semesters ?? []
  const current = semesters.find((semester) => semester.name === selected) ?? semesters[0]
  const counts = {
    required: current?.courses.filter((course) => course.kind === 'required').length ?? 0,
    elective: current?.courses.filter((course) => course.kind === 'elective').length ?? 0
  }
  const visibleCourses =
    current?.courses.filter((course) => kindFilter === 'all' || course.kind === kindFilter) ?? []

  async function refresh(): Promise<void> {
    if (!view.cache && onRefreshRequest) {
      setBusy(true)
      setError(null)
      try {
        await onRefreshRequest()
      } finally {
        setBusy(false)
      }
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await window.api.refreshSemester()
      setView(result.view)
      if (result.view.cache) {
        const names = result.view.cache.semesters.map((s) => s.name)
        setSelected((prev) => (names.includes(prev) ? prev : (names[0] ?? '')))
        onRefreshed?.(result.view)
      }
      if (!result.ok) setError(result.message ?? 'Không tải được dữ liệu.')
    } catch {
      setError('Không kết nối được với ứng dụng. Dữ liệu hiện có được giữ nguyên.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card wide" aria-labelledby="semester-title">
      <div className="section-head">
        <h2 id="semester-title">Môn học của tôi</h2>
        {ready && (
          <button type="button" onClick={refresh} disabled={busy}>
            {busy ? 'Đang cập nhật…' : view.cache ? 'Cập nhật' : 'Cập nhật lịch'}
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
          Dữ liệu đã cũ (tải lúc {new Date(view.cache.fetchedAt).toLocaleString('vi-VN')}). Nhấn
          “Cập nhật” để làm mới.
        </p>
      )}

      {!ready && <p className="muted">Đang đọc dữ liệu học kỳ…</p>}

      {ready && !view.cache && (
        <p className="muted">
          Chưa có lịch học phần. Khi đến đợt đăng ký, nhấn “Cập nhật lịch” để tải lại.
        </p>
      )}

      {view.cache && current && (
        <>
          <p className="muted">
            Danh sách môn trong chương trình đào tạo. Cột <strong>Loại</strong> phân biệt môn bắt
            buộc và môn tự chọn; cột <strong>Trạng thái</strong> cho biết môn đã đạt, không đủ điều
            kiện hay chưa học. Môn không hợp lệ sẽ bị khoá khi chọn.
          </p>
          <div className="toolbar">
            <label htmlFor="semester-select">Học kỳ</label>
            <select
              id="semester-select"
              value={current.name}
              onChange={(event) => setSelected(event.target.value)}
            >
              {semesters.map((semester) => (
                <option key={semester.name} value={semester.name}>
                  {semester.name} ({semester.courses.length} môn học)
                </option>
              ))}
            </select>
            <span className="muted small">
              {counts.required} bắt buộc · {counts.elective} tự chọn
            </span>
          </div>

          <div className="semester-tabs" role="tablist" aria-label="Lọc loại môn">
            {(
              [
                { value: 'all', label: `Tất cả (${counts.required + counts.elective})` },
                { value: 'required', label: `Bắt buộc (${counts.required})` },
                { value: 'elective', label: `Tự chọn (${counts.elective})` }
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={kindFilter === item.value}
                className={`semester-tab ${kindFilter === item.value ? 'active' : ''}`}
                onClick={() => setKindFilter(item.value)}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {visibleCourses.length === 0 ? (
            <p className="muted">
              {kindFilter === 'all'
                ? 'Học kỳ này chưa có môn học.'
                : `Không có môn ${kindFilter === 'required' ? 'bắt buộc' : 'tự chọn'} trong học kỳ này.`}
            </p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã môn học</th>
                  <th>Tên môn học</th>
                  <th>Tín chỉ</th>
                  <th>Loại</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {visibleCourses.map((course) => (
                  <tr
                    key={`${current.name}-${course.code}`}
                    className={course.status === 'open' ? '' : 'dimmed'}
                  >
                    <td>{course.code}</td>
                    <td>{course.name}</td>
                    <td>{course.credits}</td>
                    <td>
                      <span className={`badge ${course.kind}`}>{KIND_LABEL[course.kind]}</span>
                    </td>
                    <td>
                      <span className={`badge ${course.status}`}>
                        {STATUS_LABEL[course.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  )
}
