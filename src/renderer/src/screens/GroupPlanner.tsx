import { useEffect, useRef, useState, type FormEvent } from 'react'
import TimetableGrid from '../components/TimetableGrid'
import GroupMemberResult from '../components/GroupMemberResult'
import {
  defaultSelectedForSemester,
  groupOf,
  isSelectable,
  SPORTS_GROUP,
  toggleCourseSelection
} from '../selection'
import type { AccountInfo } from '@shared/ipc'
import type {
  Block,
  Course,
  CourseStatus,
  SemesterCourses,
  TeacherPreferences
} from '@shared/types'
import { getTeacherPreference, toggleTeacherState } from '@shared/teacherPrefs'
import type { JointPlan } from '@services/joint'

const STATUS_LABEL: Record<CourseStatus, string> = {
  passed: 'Đã đạt',
  notEligible: 'Không đủ điều kiện',
  open: 'Chưa học'
}

function teacherSelectionCount(prefs?: TeacherPreferences): number {
  if (!prefs) return 0
  return Object.values(prefs).reduce(
    (total, item) => total + item.prefer.length + item.avoid.length,
    0
  )
}

function upsert(list: AccountInfo[], account: AccountInfo): AccountInfo[] {
  const index = list.findIndex((item) => item.id === account.id)
  if (index === -1) return [...list, account]
  const next = [...list]
  next[index] = account
  return next
}

export default function GroupPlanner(): React.JSX.Element {
  const [accounts, setAccounts] = useState<AccountInfo[]>([])
  const [selections, setSelections] = useState<Record<string, string[]>>({})
  const [semesterNames, setSemesterNames] = useState<Record<string, string>>({})
  const [blocked, setBlocked] = useState<Record<string, Block[]>>({})
  const [teacherOptions, setTeacherOptions] = useState<Record<string, Record<string, string[]>>>({})
  const [teacherPrefs, setTeacherPrefs] = useState<Record<string, TeacherPreferences>>({})
  const [teacherBusy, setTeacherBusy] = useState<Record<string, boolean>>({})
  const [teacherErrors, setTeacherErrors] = useState<Record<string, string | null>>({})
  const [teacherLoaded, setTeacherLoaded] = useState<Record<string, string>>({})
  const loadTeachersRef = useRef<(account: AccountInfo, courses: string[]) => void>(() => undefined)
  const mountedRef = useRef(false)
  const [plan, setPlan] = useState<JointPlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [generatedAt] = useState(() => new Date().toLocaleDateString('vi-VN'))

  const [newStudentId, setNewStudentId] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    mountedRef.current = true
    let alive = true
    async function load(): Promise<void> {
      try {
        const result = await window.api.listAccounts()
        if (!alive) return
        const loaded: AccountInfo[] = []
        for (const account of result.accounts) {
          let resolved = account
          if (resolved.semesters.length === 0) {
            const ensured = await window.api.ensureAccount(resolved.id)
            if (ensured.ok && ensured.account) {
              resolved = ensured.account
            } else if (ensured.message) {
              setError(`${resolved.name}: ${ensured.message}`)
            }
          }
          if (!alive) return
          loaded.push(resolved)
          const cells = await window.api.getAccountBlocked(resolved.id).catch(() => [])
          if (!alive) return
          setBlocked((prev) => ({ ...prev, [resolved.id]: cells }))
          const semester = resolved.semesters[0]
          if (semester) {
            const defaults = defaultSelectedForSemester(semester)
            setSelections((prev) =>
              prev[resolved.id] !== undefined ? prev : { ...prev, [resolved.id]: defaults }
            )
            setSemesterNames((prev) => ({
              ...prev,
              [resolved.id]: prev[resolved.id] ?? semester.name
            }))
            if (defaults.length > 0) loadTeachersRef.current(resolved, defaults)
          }
        }
        setAccounts(loaded)
      } catch {
        if (alive) setError('Không tải được danh sách tài khoản.')
      } finally {
        if (alive) setReady(true)
      }
    }
    void load()
    return () => {
      alive = false
      mountedRef.current = false
    }
  }, [])

  function currentSemester(account: AccountInfo): SemesterCourses | undefined {
    const name = semesterNames[account.id]
    return account.semesters.find((semester) => semester.name === name) ?? account.semesters[0]
  }

  function selectedFor(account: AccountInfo): string[] {
    return selections[account.id] ?? []
  }

  function changeSemester(account: AccountInfo, name: string): void {
    setSemesterNames((prev) => ({ ...prev, [account.id]: name }))
    setPlan(null)
  }

  function toggleCourse(account: AccountInfo, course: Course): void {
    const semester = currentSemester(account)
    if (!semester) return
    const allCourses = account.semesters.flatMap((item) => item.courses)
    const next = toggleCourseSelection(course, selections[account.id] ?? [], allCourses)
    setSelections((prev) => ({ ...prev, [account.id]: next }))
    if (next.length > 0) void loadAccountTeachers(account, next)
    setPlan(null)
  }

  function toggleBlocked(account: AccountInfo, day: number, period: number): void {
    const cells = blocked[account.id] ?? []
    const exists = cells.some((cell) => cell.day === day && cell.periods.includes(period))
    const next = exists
      ? cells.filter((cell) => !(cell.day === day && cell.periods.includes(period)))
      : [...cells, { day, periods: [period] }]
    setBlocked((prev) => ({ ...prev, [account.id]: next }))
    setPlan(null)
    void window.api
      .saveAccountBlocked({ accountId: account.id, cells: next })
      .catch(() => setError('Không lưu được thời gian bận của tài khoản.'))
  }

  function clearBlocked(account: AccountInfo): void {
    setBlocked((prev) => ({ ...prev, [account.id]: [] }))
    setPlan(null)
    void window.api
      .saveAccountBlocked({ accountId: account.id, cells: [] })
      .catch(() => setError('Không lưu được thời gian bận của tài khoản.'))
  }

  async function loadAccountTeachers(
    account: AccountInfo,
    coursesOverride?: string[]
  ): Promise<void> {
    const courses = coursesOverride ?? selectedFor(account)
    if (courses.length === 0) {
      setTeacherOptions((prev) => ({ ...prev, [account.id]: {} }))
      return
    }
    const signature = courses.join('|')
    if (teacherLoaded[account.id] === signature) return
    setTeacherBusy((prev) => ({ ...prev, [account.id]: true }))
    setTeacherErrors((prev) => ({ ...prev, [account.id]: null }))
    try {
      const result = await window.api.getAccountTeacherOptions(account.id, courses)
      if (!mountedRef.current) return
      if (!result.ok) {
        setTeacherErrors((prev) => ({
          ...prev,
          [account.id]: result.message ?? 'Không tải được danh sách giảng viên.'
        }))
        return
      }
      setTeacherOptions((prev) => ({ ...prev, [account.id]: result.options }))
      setTeacherLoaded((prev) => ({ ...prev, [account.id]: signature }))
    } catch {
      if (mountedRef.current) {
        setTeacherErrors((prev) => ({
          ...prev,
          [account.id]: 'Không kết nối được với ứng dụng để tải danh sách giảng viên.'
        }))
      }
    } finally {
      if (mountedRef.current) setTeacherBusy((prev) => ({ ...prev, [account.id]: false }))
    }
  }

  loadTeachersRef.current = (account, courses) => {
    void loadAccountTeachers(account, courses)
  }

  async function addAccount(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setAdding(true)
    setAddError(null)
    try {
      const result = await window.api.addAccount({
        studentId: newStudentId,
        password: newPassword
      })
      if (!result.ok || !result.account) {
        setAddError(result.message ?? 'Không thêm được tài khoản.')
        return
      }
      const account = result.account
      setAccounts((prev) => upsert(prev, account))
      const semester = account.semesters[0]
      if (semester) {
        const defaults = selections[account.id] ?? defaultSelectedForSemester(semester)
        setSelections((prev) => ({ ...prev, [account.id]: defaults }))
        setSemesterNames((prev) => ({ ...prev, [account.id]: semester.name }))
        if (defaults.length > 0) void loadAccountTeachers(account, defaults)
      }
      const cells = await window.api.getAccountBlocked(account.id).catch(() => [])
      setBlocked((prev) => ({ ...prev, [account.id]: cells }))
      setNewStudentId('')
      setPlan(null)
    } catch {
      setAddError('Không kết nối được với ứng dụng để thêm tài khoản.')
    } finally {
      setNewPassword('')
      setAdding(false)
    }
  }

  async function removeAccount(account: AccountInfo): Promise<void> {
    if (account.current) return
    if (!window.confirm(`Xoá tài khoản ${account.name} khỏi nhóm?`)) return
    const ok = await window.api.removeAccount(account.id).catch(() => false)
    if (!ok) {
      setError('Không xoá được tài khoản khỏi nhóm.')
      return
    }
    setAccounts((prev) => prev.filter((item) => item.id !== account.id))
    setPlan(null)
  }

  async function solve(): Promise<void> {
    if (accounts.length === 0) {
      setError('Chưa có tài khoản nào trong nhóm.')
      return
    }
    setBusy(true)
    setError(null)
    setSuggestions([])
    try {
      const result = await window.api.solveJoint({
        users: accounts.map((account) => ({
          accountId: account.id,
          courses: selectedFor(account),
          blocked: blocked[account.id] ?? [],
          teacherPreferences: teacherPrefs[account.id] ?? {}
        }))
      })
      if (!result.ok || !result.plan) {
        setPlan(null)
        setError(result.message ?? 'Không xếp được lịch chung.')
        setSuggestions(result.suggestions ?? [])
        return
      }
      setPlan(result.plan)
      setSuggestions([])
    } catch {
      setError('Không kết nối được với ứng dụng để xếp lịch chung.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card wide" aria-labelledby="group-title">
      <div className="section-head">
        <h2 id="group-title">Xếp lịch nhóm</h2>
        <button type="button" onClick={() => void solve()} disabled={busy || accounts.length === 0}>
          {busy ? 'Đang xếp lịch…' : 'Xếp lịch cho nhóm'}
        </button>
      </div>
      <p className="muted">
        Thêm tài khoản của từng người, chọn môn và thời gian bận. Mỗi người có thể chọn môn từ nhiều
        học kỳ; lựa chọn được giữ khi chuyển kỳ. Ứng dụng sẽ xếp lịch hợp lệ cho tất cả thành viên
        và ưu tiên các môn mọi người được học cùng lớp.
      </p>

      <form className="add-account-form" onSubmit={addAccount}>
        <label htmlFor="new-student-id">Tài khoản Vimaru (mã sinh viên)</label>
        <input
          id="new-student-id"
          value={newStudentId}
          onChange={(event) => setNewStudentId(event.target.value)}
          autoComplete="off"
          required
        />
        <label htmlFor="new-password">Mật khẩu</label>
        <input
          id="new-password"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          autoComplete="new-password"
          required
        />
        <button type="submit" disabled={adding}>
          {adding ? 'Đang thêm…' : 'Thêm tài khoản'}
        </button>
      </form>
      <p className="muted small">
        Mật khẩu chỉ dùng để đăng nhập, không được lưu ra đĩa. Tài khoản thêm vào nhóm chỉ dùng
        trong phiên làm việc này; đóng ứng dụng sẽ cần thêm lại.
      </p>
      {addError && (
        <p className="notice error" role="alert">
          {addError}
        </p>
      )}

      {ready && accounts.length === 0 && (
        <p className="muted">Chưa có tài khoản trong nhóm. Hãy thêm tài khoản ở trên.</p>
      )}

      <div className="group-accounts">
        {accounts.map((account) => {
          const semester = currentSemester(account)
          const courses = semester?.courses ?? []
          const chosen = new Set(selectedFor(account))
          const chosenCount = chosen.size
          const teacherCount = teacherSelectionCount(teacherPrefs[account.id])
          const sport = courses.find(
            (course) => groupOf(course) === SPORTS_GROUP && chosen.has(course.code)
          )
          const names: Record<string, string> = {}
          for (const semesterItem of account.semesters) {
            for (const course of semesterItem.courses) names[course.code] = course.name
          }
          return (
            <details key={account.id} className="account-card" open={account.current || undefined}>
              <summary>
                <strong>{account.name}</strong>
                {account.studentId && <span className="muted"> · {account.studentId}</span>}
                <span className="muted"> · đã chọn {chosenCount} môn học</span>
                {!account.current && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={(event) => {
                      event.preventDefault()
                      void removeAccount(account)
                    }}
                  >
                    Xoá
                  </button>
                )}
              </summary>

              {account.semesters.length > 1 && (
                <div className="toolbar">
                  <label htmlFor={`semester-${account.id}`}>Học kỳ</label>
                  <select
                    id={`semester-${account.id}`}
                    value={semester?.name ?? ''}
                    onChange={(event) => changeSemester(account, event.target.value)}
                  >
                    {account.semesters.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  {sport && <span className="muted">Thể thao: {sport.name}</span>}
                </div>
              )}

              <ul className="course-list">
                {courses.map((course) => (
                  <li key={course.code} className={isSelectable(course) ? '' : 'locked'}>
                    <label>
                      <input
                        type="checkbox"
                        checked={chosen.has(course.code)}
                        disabled={!isSelectable(course)}
                        onChange={() => toggleCourse(account, course)}
                        aria-label={`${account.name}: chọn ${course.name}`}
                      />
                      <span className="course-code">{course.code}</span>
                      <span className="course-name">{course.name}</span>
                      <span className="course-credits">{course.credits} TC</span>
                      {groupOf(course) === SPORTS_GROUP && (
                        <span className="badge open">Thể thao (chọn 1 môn)</span>
                      )}
                      <span className={`badge ${course.status}`}>
                        {STATUS_LABEL[course.status]}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>

              <details className="teacher-panel">
                <summary>
                  <span>Chọn giảng viên (không bắt buộc)</span>
                  {teacherCount > 0 && <span className="badge open">Đã chọn {teacherCount}</span>}
                </summary>
                <p className="muted small">
                  Nhấn tên giảng viên để chuyển: mong muốn → không mong muốn → bỏ chọn.
                </p>
                {teacherBusy[account.id] && (
                  <p className="muted small">Đang tải danh sách giảng viên…</p>
                )}
                {teacherErrors[account.id] && (
                  <p className="notice error" role="alert">
                    {teacherErrors[account.id]}
                  </p>
                )}
                <div className="teacher-courses">
                  {selectedFor(account).map((code) => {
                    const teachers = teacherOptions[account.id]?.[code] ?? []
                    if (teachers.length === 0) {
                      if (!teacherLoaded[account.id] || teacherBusy[account.id]) return null
                      return (
                        <div key={code} className="teacher-course">
                          <div className="teacher-course-title">{names[code] ?? code}</div>
                          <p className="muted small">
                            Môn này chưa có lớp hoặc chưa có giảng viên trong đợt đăng ký này.
                          </p>
                        </div>
                      )
                    }
                    const preference = getTeacherPreference(teacherPrefs[account.id] ?? {}, code)
                    return (
                      <div key={code} className="teacher-course">
                        <div className="teacher-course-title">{names[code] ?? code}</div>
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
                                onClick={() => {
                                  setTeacherPrefs((prev) => ({
                                    ...prev,
                                    [account.id]: toggleTeacherState(
                                      prev[account.id] ?? {},
                                      code,
                                      teacher
                                    )
                                  }))
                                  setPlan(null)
                                }}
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
                <p className="muted small">Thời gian bận (không muốn học) của {account.name}</p>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => clearBlocked(account)}
                  disabled={(blocked[account.id]?.length ?? 0) === 0}
                >
                  Xoá tất cả
                </button>
              </div>
              <TimetableGrid
                blocked={blocked[account.id] ?? []}
                courseNames={names}
                onToggle={(day, period) => toggleBlocked(account, day, period)}
              />
            </details>
          )
        })}
      </div>

      {error && (
        <div className="notice error" role="alert">
          <p>{error}</p>
          {suggestions.length > 0 && (
            <ul>
              {suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {plan && (
        <section className="joint-result" aria-labelledby="joint-result-title">
          <h3 id="joint-result-title">Kết quả xếp lịch nhóm</h3>
          <p>
            <strong>{plan.fullSharedCourses}</strong> môn học được tất cả thành viên chọn ·{' '}
            <strong>{plan.coAttendance}</strong> lượt học cùng lớp.
          </p>
          {plan.shared.length === 0 ? (
            <p className="muted">
              Chưa tìm thấy môn học chung. Mỗi thành viên vẫn có thời khóa biểu hợp lệ.
            </p>
          ) : (
            <ul className="shared-list">
              {plan.shared.map((course) => (
                <li key={`${course.courseCode}-${course.sectionId}`}>
                  <strong>{course.courseName ?? course.courseCode}</strong> – {course.sectionId}
                  {course.cohort ? `.${course.cohort}` : ''}: {course.userNames.join(', ')}{' '}
                  {course.all ? (
                    <span className="badge passed">Tất cả thành viên</span>
                  ) : (
                    <span className="badge open">Một phần thành viên</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {plan.users.map((userPlan) => {
            const account = accounts.find((item) => item.id === userPlan.id)
            const names: Record<string, string> = {}
            for (const semesterItem of account?.semesters ?? []) {
              for (const course of semesterItem.courses) names[course.code] = course.name
            }
            return (
              <GroupMemberResult
                key={userPlan.id}
                name={userPlan.name}
                solution={userPlan.solution}
                blocked={blocked[userPlan.id] ?? []}
                courseNames={names}
                semesterName={semesterNames[userPlan.id]}
                generatedAt={generatedAt}
                allowRegistration={userPlan.id === 'current'}
              />
            )
          })}
        </section>
      )}
    </section>
  )
}
