import { useEffect, useRef, useState, type FormEvent } from 'react'
import TimetableGrid from '../components/TimetableGrid'
import GroupMemberResult from '../components/GroupMemberResult'
import TeacherPanel from '../components/TeacherPanel'
import {
  defaultSelectedForSemester,
  groupOf,
  isSelectable,
  SPORTS_GROUP,
  toggleCourseSelection
} from '../selection'
import type { AccountInfo, LoginProgress } from '@shared/ipc'
import type {
  Block,
  Course,
  CourseStatus,
  SemesterCourses,
  TeacherPreference,
  TeacherPreferences
} from '@shared/types'
import { toggleTeacherState } from '@shared/teacherPrefs'
import { summarizePlan, type JointPlan } from '@services/joint'
import { variantKey, type SectionChoice } from '@services/solver'
import {
  loadGroupAccountState,
  loadGroupPlan,
  saveGroupAccountState,
  saveGroupPlan,
  type GroupAccountState
} from '../uiState'

const EMPTY_BLOCKS: Block[] = []
const EMPTY_TEACHER_PREFS: TeacherPreferences = {}

const STATUS_LABEL: Record<CourseStatus, string> = {
  passed: 'Đã đạt',
  notEligible: 'Không đủ điều kiện',
  open: 'Chưa học'
}

function groupStateKey(account: AccountInfo): string {
  return account.studentId || account.id
}

function availableCourseCodes(account: AccountInfo): Set<string> {
  return new Set(account.semesters.flatMap((semester) => semester.courses.map((c) => c.code)))
}

function restoredCourses(account: AccountInfo, stored: GroupAccountState | null): string[] | null {
  if (!stored) return null
  const available = availableCourseCodes(account)
  return stored.courses.filter((code) => available.has(code))
}

function restoredSemester(
  account: AccountInfo,
  stored: GroupAccountState | null
): SemesterCourses | undefined {
  return (
    account.semesters.find((semester) => semester.name === stored?.semesterName) ??
    account.semesters[0]
  )
}

function upsert(list: AccountInfo[], account: AccountInfo): AccountInfo[] {
  const index = list.findIndex((item) => item.id === account.id)
  if (index === -1) return [...list, account]
  const next = [...list]
  next[index] = account
  return next
}

export interface GroupPlannerProps {
  reloadKey?: number
}

export default function GroupPlanner({ reloadKey = 0 }: GroupPlannerProps): React.JSX.Element {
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
  const [busyView, setBusyView] = useState<Record<string, boolean>>({})
  const [generatedAt] = useState(() => new Date().toLocaleDateString('vi-VN'))

  const [newStudentId, setNewStudentId] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [addProgress, setAddProgress] = useState<LoginProgress | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    mountedRef.current = true
    let alive = true
    setReady(false)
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
          const stored = loadGroupAccountState(groupStateKey(resolved))
          const cells = await window.api.getAccountBlocked(resolved.id).catch(() => [])
          if (!alive) return
          setBlocked((prev) => ({
            ...prev,
            [resolved.id]: cells.length > 0 ? cells : (stored?.blocked ?? [])
          }))
          const semester = restoredSemester(resolved, stored)
          if (semester) {
            const defaults =
              restoredCourses(resolved, stored) ?? defaultSelectedForSemester(semester)
            setSelections((prev) =>
              prev[resolved.id] !== undefined ? prev : { ...prev, [resolved.id]: defaults }
            )
            setSemesterNames((prev) => ({
              ...prev,
              [resolved.id]: prev[resolved.id] ?? semester.name
            }))
            setTeacherPrefs((prev) => ({
              ...prev,
              [resolved.id]: prev[resolved.id] ?? stored?.teacherPrefs ?? EMPTY_TEACHER_PREFS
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
  }, [reloadKey])

  useEffect(() => {
    if (!ready) return
    for (const account of accounts) {
      if (account.semesters.length === 0 && selections[account.id] === undefined) continue
      saveGroupAccountState(groupStateKey(account), {
        courses: selections[account.id] ?? [],
        semesterName: semesterNames[account.id],
        teacherPrefs: teacherPrefs[account.id] ?? EMPTY_TEACHER_PREFS,
        blocked: blocked[account.id] ?? EMPTY_BLOCKS
      })
    }
  }, [ready, accounts, selections, semesterNames, teacherPrefs, blocked])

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
    setAddProgress(null)
    const unsubscribe = window.api.onLoginProgress?.((next) => setAddProgress(next))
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
      const stored = loadGroupAccountState(groupStateKey(account))
      const semester = restoredSemester(account, stored)
      if (semester) {
        const defaults =
          selections[account.id] ??
          restoredCourses(account, stored) ??
          defaultSelectedForSemester(semester)
        setSelections((prev) => ({ ...prev, [account.id]: defaults }))
        setSemesterNames((prev) => ({ ...prev, [account.id]: semester.name }))
        setTeacherPrefs((prev) => ({
          ...prev,
          [account.id]: stored?.teacherPrefs ?? EMPTY_TEACHER_PREFS
        }))
        if (defaults.length > 0) void loadAccountTeachers(account, defaults)
      }
      const cells = await window.api.getAccountBlocked(account.id).catch(() => [])
      setBlocked((prev) => ({
        ...prev,
        [account.id]: cells.length > 0 ? cells : (stored?.blocked ?? [])
      }))
      setNewStudentId('')
      setPlan(null)
      void window.api.prefetchAccountRemaining?.(account.id).catch(() => undefined)
    } catch {
      setAddError('Không kết nối được với ứng dụng để thêm tài khoản.')
    } finally {
      unsubscribe?.()
      setAddProgress(null)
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

  function chooseJointAlternative(userId: string, courseCode: string, choice: SectionChoice): void {
    setPlan((previous) => {
      if (!previous) return previous
      const source = previous.users.find((userPlan) => userPlan.id === userId)
      const sourceAssignment = source?.solution.assignments.find(
        (assignment) => assignment.courseCode === courseCode
      )
      if (!sourceAssignment) return previous
      const oldKey = variantKey({
        sectionId: sourceAssignment.sectionId,
        cohort: sourceAssignment.cohort
      })
      const users = previous.users.map((userPlan) => {
        const current = userPlan.solution.assignments.find(
          (assignment) => assignment.courseCode === courseCode
        )
        if (
          !current ||
          variantKey({ sectionId: current.sectionId, cohort: current.cohort }) !== oldKey
        ) {
          return userPlan
        }
        const assignments = userPlan.solution.assignments.map((assignment) =>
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
        return { ...userPlan, solution: { ...userPlan.solution, assignments } }
      })
      const summary = summarizePlan(
        users.map((userPlan) => ({ id: userPlan.id, name: userPlan.name })),
        users.map((userPlan) => userPlan.solution)
      )
      return { ...previous, users, ...summary }
    })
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
          teacherPreferences: effectiveTeacherPrefs(account)
        }))
      })
      if (!result.ok || !result.plan) {
        setPlan(null)
        setError(result.message ?? 'Không xếp được lịch chung.')
        setSuggestions(result.suggestions ?? [])
        return
      }
      setPlan(result.plan)
      setBusyView({})
      setSuggestions([])
    } catch {
      setError('Không kết nối được với ứng dụng để xếp lịch chung.')
    } finally {
      setBusy(false)
    }
  }

  const owners = new Map<string, Set<string>>()
  const allCourseNames: Record<string, string> = {}
  for (const account of accounts) {
    for (const semesterItem of account.semesters) {
      for (const course of semesterItem.courses) allCourseNames[course.code] = course.name
    }
    for (const code of selectedFor(account)) {
      const set = owners.get(code) ?? new Set<string>()
      set.add(account.id)
      owners.set(code, set)
    }
  }
  const sharedCourseCodes = [...owners.entries()]
    .filter(([, ids]) => ids.size >= 2)
    .map(([code]) => code)
    .sort()
  const sharedCourseSet = new Set(sharedCourseCodes)

  const groupOptions: Record<string, string[]> = {}
  for (const code of sharedCourseCodes) {
    const teachers = new Set<string>()
    for (const account of accounts) {
      for (const teacher of teacherOptions[account.id]?.[code] ?? []) teachers.add(teacher)
    }
    groupOptions[code] = [...teachers]
  }

  function mergedSharedPreference(code: string): TeacherPreference {
    const prefer = new Set<string>()
    const avoid = new Set<string>()
    for (const account of accounts) {
      if (!selectedFor(account).includes(code)) continue
      const preference = teacherPrefs[account.id]?.[code]
      if (!preference) continue
      for (const teacher of preference.prefer) prefer.add(teacher)
      for (const teacher of preference.avoid) avoid.add(teacher)
    }
    return { prefer: [...prefer].filter((teacher) => !avoid.has(teacher)), avoid: [...avoid] }
  }

  const groupTeacherPrefs: TeacherPreferences = {}
  for (const code of sharedCourseCodes) {
    const merged = mergedSharedPreference(code)
    if (merged.prefer.length > 0 || merged.avoid.length > 0) groupTeacherPrefs[code] = merged
  }

  const sharedBusy = accounts.some(
    (account) =>
      (teacherBusy[account.id] ?? false) &&
      selectedFor(account).some((code) => sharedCourseSet.has(code))
  )
  const sharedLoaded = sharedCourseCodes.every((code) =>
    accounts
      .filter((account) => selectedFor(account).includes(code))
      .every((account) => teacherLoaded[account.id] === selectedFor(account).join('|'))
  )
  const sharedError =
    accounts
      .filter((account) => selectedFor(account).some((code) => sharedCourseSet.has(code)))
      .map((account) => teacherErrors[account.id])
      .find(Boolean) ?? null

  function effectiveTeacherPrefs(account: AccountInfo): TeacherPreferences {
    const next: TeacherPreferences = { ...(teacherPrefs[account.id] ?? EMPTY_TEACHER_PREFS) }
    for (const code of sharedCourseCodes) {
      const merged = groupTeacherPrefs[code]
      if (merged) next[code] = merged
      else delete next[code]
    }
    return next
  }

  function toggleSharedTeacher(code: string, teacher: string): void {
    const current = groupTeacherPrefs[code] ?? { prefer: [], avoid: [] }
    const toggled = toggleTeacherState({ [code]: current }, code, teacher)
    const next = toggled[code] ?? { prefer: [], avoid: [] }
    setTeacherPrefs((prev) => {
      const updated = { ...prev }
      for (const account of accounts) {
        if (!selectedFor(account).includes(code)) continue
        const accountPrefs = { ...(prev[account.id] ?? {}) }
        if (next.prefer.length === 0 && next.avoid.length === 0) delete accountPrefs[code]
        else accountPrefs[code] = next
        updated[account.id] = accountPrefs
      }
      return updated
    })
    setPlan(null)
  }

  function canonicalPrefs(prefs: TeacherPreferences | undefined): unknown {
    const source = prefs ?? {}
    return Object.keys(source)
      .sort()
      .map((code) => [code, [...source[code]!.prefer].sort(), [...source[code]!.avoid].sort()])
  }

  const planKey = JSON.stringify(
    accounts.map((account) => ({
      id: account.id,
      regId: account.regId,
      semester: semesterNames[account.id] ?? '',
      courses: [...selectedFor(account)].sort(),
      teacherPrefs: canonicalPrefs(teacherPrefs[account.id]),
      blocked: (blocked[account.id] ?? []).map((item) => ({
        day: item.day,
        periods: [...item.periods].sort((a, b) => a - b)
      }))
    }))
  )

  useEffect(() => {
    if (!ready || accounts.length === 0 || plan) return
    const stored = loadGroupPlan(planKey)
    if (stored) setPlan(stored)
  }, [ready, accounts.length, plan, planKey])

  useEffect(() => {
    if (plan) saveGroupPlan(planKey, plan)
  }, [plan, planKey])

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

      <div className="guide-box">
        <strong>Cách xếp lịch nhóm:</strong>
        <ol>
          <li>Thêm tài khoản, chọn môn và đánh dấu ô bận cho từng người.</li>
          <li>Chọn giảng viên mong muốn/không mong muốn nếu có yêu cầu.</li>
          <li>Nhấn “Xếp lịch cho nhóm” để tạo thời khóa biểu hợp lệ cho mọi người.</li>
          <li>Mở từng thành viên để xem/xuất ảnh, phiếu, .ics hoặc đổi lớp cùng khung giờ.</li>
        </ol>
      </div>
      <p className="muted small">
        Quy tắc tòa: trong mỗi buổi sáng/chiều, các môn không thể chất phải cùng một tòa A/B/C; lớp
        thể chất được phép đi cùng tòa A hoặc C.
      </p>

      {sharedCourseCodes.length > 0 && (
        <section className="group-teacher-panel" aria-labelledby="group-teacher-title">
          <h3 id="group-teacher-title">Giảng viên chung</h3>
          <p className="muted small">
            Các môn từ 2 thành viên trở lên dùng chung một lựa chọn giảng viên; thay đổi áp dụng cho
            tất cả các bạn đang chọn môn đó.
          </p>
          <TeacherPanel
            courses={sharedCourseCodes}
            courseNames={allCourseNames}
            options={groupOptions}
            preferences={groupTeacherPrefs}
            busy={sharedBusy}
            loaded={sharedLoaded}
            error={sharedError}
            onToggle={toggleSharedTeacher}
          />
        </section>
      )}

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
        Mật khẩu chỉ dùng để đăng nhập, không được lưu ra đĩa. Dữ liệu chương trình/lớp, môn học và
        giảng viên của tài khoản đã thêm được lưu trên máy để dùng lại; muốn cập nhật dữ liệu mới,
        hãy xoá tài khoản rồi thêm lại.
      </p>
      {addError && (
        <p className="notice error" role="alert">
          {addError}
        </p>
      )}
      {adding && addProgress && (
        <p className="notice info" role="status">
          {addProgress.phase === 'queue'
            ? `Bạn đang trong hàng đợi${addProgress.position ? ` – vị trí ${addProgress.position}` : ''}.`
            : addProgress.message}
          {addProgress.detail && <span className="muted"> {addProgress.detail}</span>}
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
          const privateCourses = selectedFor(account).filter((code) => !sharedCourseSet.has(code))
          const userPlan = plan?.users.find((item) => item.id === account.id)
          const sport = courses.find(
            (course) => groupOf(course) === SPORTS_GROUP && chosen.has(course.code)
          )
          const names: Record<string, string> = {}
          for (const semesterItem of account.semesters) {
            for (const course of semesterItem.courses) names[course.code] = course.name
          }
          return (
            <details
              key={account.id}
              className="account-card"
              open={account.current || Boolean(plan) || Boolean(busyView[account.id]) || undefined}
            >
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
                      {course.kind === 'elective' && (
                        <span className="badge elective">Tự chọn</span>
                      )}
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

              {privateCourses.length > 0 && (
                <TeacherPanel
                  courses={privateCourses}
                  courseNames={names}
                  options={teacherOptions[account.id] ?? {}}
                  preferences={teacherPrefs[account.id] ?? EMPTY_TEACHER_PREFS}
                  busy={teacherBusy[account.id] ?? false}
                  loaded={teacherLoaded[account.id] === selectedFor(account).join('|')}
                  error={teacherErrors[account.id] ?? null}
                  onToggle={(code, teacher) => {
                    setTeacherPrefs((prev) => ({
                      ...prev,
                      [account.id]: toggleTeacherState(prev[account.id] ?? {}, code, teacher)
                    }))
                    setPlan(null)
                  }}
                />
              )}

              {userPlan && (
                <div className="toolbar member-plan-tabs">
                  <span className="muted small">Kết quả cho {account.name}</span>
                  <button
                    type="button"
                    className={busyView[account.id] ? 'secondary' : ''}
                    onClick={() => setBusyView((prev) => ({ ...prev, [account.id]: false }))}
                  >
                    Thời khóa biểu
                  </button>
                  <button
                    type="button"
                    className={busyView[account.id] ? '' : 'secondary'}
                    onClick={() => setBusyView((prev) => ({ ...prev, [account.id]: true }))}
                  >
                    Ô bận
                  </button>
                </div>
              )}

              {userPlan && !busyView[account.id] ? (
                <GroupMemberResult
                  name={account.name}
                  solution={userPlan.solution}
                  blocked={blocked[account.id] ?? EMPTY_BLOCKS}
                  courseNames={names}
                  semesterName={semesterNames[account.id]}
                  generatedAt={generatedAt}
                  teacherPreferences={effectiveTeacherPrefs(account)}
                  allowRegistration
                  accountId={account.id}
                  defaultOpen
                  onChooseAlternative={(courseCode, choice) =>
                    chooseJointAlternative(account.id, courseCode, choice)
                  }
                />
              ) : (
                <fieldset className="busy-panel">
                  <legend>Chọn thời gian bận của {account.name}</legend>
                  <div className="toolbar">
                    <span className="muted small">Nhấn vào ô để đánh dấu hoặc bỏ đánh dấu.</span>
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
                    blocked={blocked[account.id] ?? EMPTY_BLOCKS}
                    courseNames={names}
                    onToggle={(day, period) => toggleBlocked(account, day, period)}
                  />
                </fieldset>
              )}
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
          <p className="muted small">
            Thời khóa biểu từng thành viên hiển thị ngay trong thẻ tài khoản của người đó.
          </p>
        </section>
      )}
    </section>
  )
}
