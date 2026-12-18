import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BrowserSession } from '../automation/browserSession'
import { AutomationError, toAutomationError } from '../automation/errors'
import { ElectronDriver } from '../automation/electronDriver'
import { SessionStore, type SessionStateStore } from '../automation/sessionStore'
import { LoginService } from '../auth/login'
import { CurriculumCache } from '../store/cache'
import { BlockedStore, sanitizeBlocked } from '../store/blocked'
import { buildCoursesUrl, loadCurriculum } from '../vimaru/curriculum'
import { RegistrationService } from '../vimaru/registration'
import { SectionsService } from '../vimaru/sectionsService'
import { ProfileStore, readStudentProfile } from './profile'
import { solveJoint, type JointUserInput } from '@services/joint'
import { sanitizeTeacherPreferences } from '@shared/teacherPrefs'
import { filterSemestersForCurrent } from '@shared/semesters'
import { groupOf, SPORTS_GROUP } from '@shared/courseGroups'
import type {
  AccountInfo,
  AccountsListResult,
  AddAccountResult,
  EnsureAccountResult,
  JointSolvePayload,
  JointSolveResponse,
  LoginCredentials,
  LoginProgress,
  RegisterComponent,
  RegisterResponse,
  RegisterTarget,
  TeacherOptionsResult,
  BootstrapResult
} from '@shared/ipc'
import type { Block, CourseStatus, Section, SemesterCourses } from '@shared/types'

const SAFE_CODE = /^[A-Za-z0-9._-]{2,20}$/
const SAFE_ACCOUNT_ID = /^[A-Za-z0-9_-]{1,48}$/

export interface AccountManagerDeps {
  dataDir: string
  currentSession: () => BrowserSession
  currentSessionStore: () => SessionStore
  currentCache: () => CurriculumCache
  currentBlockedStore: () => BlockedStore
  createSession?: (partition: string) => BrowserSession
}

interface AccountEntry {
  id: string
  studentId: string
  name: string
  current: boolean
  session: BrowserSession
  sessionStore: SessionStateStore
  cache: CurriculumCache
  blockedStore: BlockedStore
  accountDir: string
  regId: string
  coursesUrl: string
  semesters: SemesterCourses[]
  /** Giữ cửa sổ ẩn mở để heartbeat phiên (tài khoản Học chung). */
  keepAlive?: boolean
}

const KEEP_ALIVE_SCRIPT = `(function(){
  fetch('/', { credentials: 'include', cache: 'no-store' }).catch(function(){});
  const roots=[...document.querySelectorAll('[role="dialog"], .modal.show, .swal2-popup, .dktt-notice')];
  for (const root of roots) {
    const text=(root.textContent||'').toLowerCase();
    if (!/phiên|hết hạn|đăng xuất|tự động/.test(text)) continue;
    const buttons=[...root.querySelectorAll('button,a,[role="button"],input[type="button"]')];
    const keep=buttons.find(function(b){
      if (b.disabled) return false;
      const t=(b.textContent||b.value||'').trim().toLowerCase();
      return /tiếp tục|ở lại|gia hạn|duy trì|kéo dài|continue|stay/.test(t);
    });
    if (keep) { keep.click(); return 'clicked'; }
  }
  const allButtons=[...document.querySelectorAll('button,a,[role="button"],input[type="button"]')];
  const anyKeep=allButtons.find(function(b){
    return !b.disabled && /tiếp tục phiên/i.test((b.textContent||b.value||'').trim());
  });
  if (anyKeep) { anyKeep.click(); return 'clicked-global'; }
  const bodyText=document.body?document.body.innerText:'';
  if (/phiên sắp hết hạn|cảnh báo phiên|sắp hết hạn do không hoạt động/i.test(bodyText)) {
    const all=[...document.querySelectorAll('button,a,[role="button"],input[type="button"]')];
    const keep=all.find(function(b){
      if (b.disabled) return false;
      return /tiếp tục phiên|tiếp tục|ở lại|gia hạn/i.test((b.textContent||b.value||'').trim());
    });
    if (keep) { keep.click(); return 'clicked-global'; }
  }
  document.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:20,clientY:20}));
  window.dispatchEvent(new Event('focus'));
  return 'ok';
})()`

interface PersistedAccount {
  id: string
  studentId: string
  name: string
  regId?: string
  coursesUrl?: string
}

function errorMessage(error: unknown): string {
  if (error instanceof AutomationError) return error.message
  return toAutomationError(error).message
}

export class AccountManager {
  private readonly accounts = new Map<string, AccountEntry>()
  private readonly sectionQueues = new Map<string, Promise<unknown>>()
  private readonly prefetchStops = new Set<string>()
  private readonly keepAliveTimer: ReturnType<typeof setInterval>

  constructor(private readonly deps: AccountManagerDeps) {
    this.keepAliveTimer = setInterval(() => {
      void this.keepAliveTick()
    }, 30000)
    this.keepAliveTimer.unref?.()
  }

  private async keepAliveTick(): Promise<void> {
    const entries = [...this.accounts.values()].filter((entry) => entry.current || entry.keepAlive)
    await Promise.all(
      entries.map(async (entry) => {
        try {
          await entry.session.eval<string>(KEEP_ALIVE_SCRIPT)
        } catch {
          // Trang đang điều hướng/đã đóng: bỏ qua tick này.
        }
      })
    )
  }

  private createSession(partition: string): BrowserSession {
    return this.deps.createSession?.(partition) ?? new BrowserSession(new ElectronDriver(partition))
  }

  private info(entry: AccountEntry): AccountInfo {
    return {
      id: entry.id,
      studentId: entry.studentId,
      name: entry.name,
      current: entry.current,
      regId: entry.regId,
      semesters: entry.semesters
    }
  }

  private entryFor(id: string): AccountEntry {
    const entry = this.accounts.get(id)
    if (!entry) throw new AutomationError('session', 'Không tìm thấy tài khoản trong nhóm.')
    return entry
  }

  private async saveAccountMeta(entry: AccountEntry): Promise<void> {
    try {
      await mkdir(entry.accountDir, { recursive: true })
      const meta: PersistedAccount = {
        id: entry.id,
        studentId: entry.studentId,
        name: entry.name,
        regId: entry.regId,
        coursesUrl: entry.coursesUrl
      }
      await writeFile(join(entry.accountDir, 'account.json'), JSON.stringify(meta), 'utf8')
    } catch {
      // Không lưu được metadata: tài khoản vẫn dùng được trong phiên hiện tại.
    }
  }

  /**
   * Khôi phục các tài khoản Học chung đã thêm trước đó từ cache trên đĩa.
   * Không khôi phục mật khẩu/phiên; dữ liệu chương trình và sections đã tải vẫn dùng offline.
   */
  private async restoreAccounts(): Promise<void> {
    const root = join(this.deps.dataDir, 'accounts')
    let ids: string[]
    try {
      ids = await readdir(root)
    } catch {
      return
    }
    for (const id of ids) {
      if (!SAFE_ACCOUNT_ID.test(id) || this.accounts.has(id)) continue
      const accountDir = join(root, id)
      try {
        const raw = await readFile(join(accountDir, 'account.json'), 'utf8')
        const meta = JSON.parse(raw) as Partial<PersistedAccount>
        if (!meta.studentId || !meta.name) continue
        const cache = new CurriculumCache(accountDir)
        const cached = await cache.load()
        if (!cached) continue
        this.accounts.set(id, {
          id,
          studentId: meta.studentId,
          name: meta.name,
          current: false,
          session: this.createSession(`persist:vimaru-${id}`),
          sessionStore: new SessionStore(accountDir),
          cache,
          blockedStore: new BlockedStore(accountDir),
          accountDir,
          regId: meta.regId || cached.regId,
          coursesUrl: meta.coursesUrl || cached.coursesUrl,
          semesters: filterSemestersForCurrent(cached.semesters)
        })
      } catch {
        // Bỏ qua thư mục tài khoản hỏng/không đọc được.
      }
    }
  }

  async ensureCurrent(): Promise<AccountEntry | null> {
    const existing = this.accounts.get('current')
    if (existing) return existing

    const sessionStore = this.deps.currentSessionStore()
    const state = await sessionStore.load()
    if (!state) return null

    const profileStore = new ProfileStore(this.deps.dataDir)
    const session = this.deps.currentSession()
    const cache = await this.deps.currentCache().load()
    let profile = await profileStore.load()
    if (!profile) {
      try {
        await session.restoreState(state)
        const read = await readStudentProfile(session)
        if (read) {
          profile = read
          await profileStore.save(read)
        }
      } catch {
        // Không lấy được profile: vẫn cho xem tài khoản hiện tại.
      }
    }

    const entry: AccountEntry = {
      id: 'current',
      studentId: profile?.studentId ?? '',
      name: profile?.name ?? 'Tài khoản hiện tại',
      current: true,
      session,
      sessionStore,
      cache: this.deps.currentCache(),
      blockedStore: this.deps.currentBlockedStore(),
      accountDir: this.deps.dataDir,
      regId: cache?.regId ?? '',
      coursesUrl: cache?.coursesUrl ?? '',
      semesters: filterSemestersForCurrent(cache?.semesters ?? [])
    }
    this.accounts.set(entry.id, entry)
    return entry
  }

  /** Gọi sau khi đăng nhập tài khoản chính để đưa tài khoản vào nhóm. */
  async registerCurrent(studentIdHint?: string): Promise<AccountInfo> {
    const profileStore = new ProfileStore(this.deps.dataDir)
    const session = this.deps.currentSession()
    let profile = await profileStore.load()
    if (!profile) {
      const read = await readStudentProfile(session).catch(() => null)
      profile = {
        studentId: read?.studentId || studentIdHint || '',
        name: read?.name || studentIdHint || 'Tài khoản hiện tại'
      }
      await profileStore.save(profile).catch(() => undefined)
    } else if (!profile.studentId && studentIdHint) {
      profile = { ...profile, studentId: studentIdHint }
      await profileStore.save(profile).catch(() => undefined)
    }

    const cache = await this.deps.currentCache().load()
    const entry: AccountEntry = {
      id: 'current',
      studentId: profile.studentId,
      name: profile.name,
      current: true,
      session,
      sessionStore: this.deps.currentSessionStore(),
      cache: this.deps.currentCache(),
      blockedStore: this.deps.currentBlockedStore(),
      accountDir: this.deps.dataDir,
      regId: cache?.regId ?? '',
      coursesUrl: cache?.coursesUrl ?? '',
      semesters: filterSemestersForCurrent(cache?.semesters ?? [])
    }
    this.accounts.set(entry.id, entry)
    return this.info(entry)
  }

  async list(): Promise<AccountsListResult> {
    await this.ensureCurrent()
    await this.restoreAccounts()
    const accounts = [...this.accounts.values()].sort(
      (a, b) => Number(b.current) - Number(a.current)
    )
    return { accounts: accounts.map((entry) => this.info(entry)) }
  }

  async addAccount(
    credentials: LoginCredentials,
    onProgress?: (progress: LoginProgress) => void
  ): Promise<AddAccountResult> {
    const studentId = credentials.studentId?.trim() ?? ''
    if (!studentId || !credentials.password) {
      return { ok: false, message: 'Vui lòng nhập mã sinh viên và mật khẩu.' }
    }
    await this.ensureCurrent()
    const existing = [...this.accounts.values()].find((entry) => entry.studentId === studentId)
    if (existing) {
      const state = await existing.sessionStore.load()
      if (state) return { ok: true, account: this.info(existing), reused: true }
      return {
        ok: false,
        message:
          'Tài khoản đã có trong nhóm với dữ liệu lưu trên máy. Xoá tài khoản rồi thêm lại để cập nhật dữ liệu mới.'
      }
    }

    const id = `acct-${randomUUID().replace(/-/g, '').slice(0, 12)}`
    const accountDir = join(this.deps.dataDir, 'accounts', id)
    const session = this.createSession(`persist:vimaru-${id}`)
    const sessionStore = new SessionStore(accountDir)
    const cache = new CurriculumCache(accountDir)
    const blockedStore = new BlockedStore(accountDir)

    try {
      await new LoginService(session, sessionStore).login(
        {
          studentId,
          password: credentials.password
        },
        onProgress
      )
      const profile = await readStudentProfile(session).catch(() => null)
      const resolvedId = profile?.studentId || studentId
      const name = profile?.name || studentId
      const duplicate = [...this.accounts.values()].find((entry) => entry.studentId === resolvedId)
      if (duplicate) {
        await session.close()
        return { ok: true, account: this.info(duplicate), reused: true }
      }

      onProgress?.({
        phase: 'logging-in',
        message: 'Đang tải chương trình học kỳ của tài khoản…'
      })
      const loaded = await loadCurriculum(session)
      const semesters = filterSemestersForCurrent(loaded.curriculum.semesters)
      await cache.save({
        regId: loaded.regId,
        coursesUrl: loaded.coursesUrl,
        fetchedAt: new Date().toISOString(),
        semesters,
        sections: {}
      })

      const entry: AccountEntry = {
        id,
        studentId: resolvedId,
        name,
        current: false,
        session,
        sessionStore,
        cache,
        blockedStore,
        accountDir,
        keepAlive: true,
        regId: loaded.regId,
        coursesUrl: loaded.coursesUrl,
        semesters
      }
      this.accounts.set(id, entry)
      await this.saveAccountMeta(entry)
      return { ok: true, account: this.info(entry), reused: false }
    } catch (error) {
      await session.close().catch(() => undefined)
      await rm(accountDir, { recursive: true, force: true }).catch(() => undefined)
      throw error
    }
  }

  private async refreshData(entry: AccountEntry): Promise<void> {
    const state = await entry.sessionStore.load()
    if (!state) {
      throw new AutomationError(
        'session',
        `${entry.name}: phiên đăng nhập đã hết hạn. Vui lòng thêm lại tài khoản.`
      )
    }
    await entry.session.restoreState(state)
    const loaded = await loadCurriculum(entry.session)
    const semesters = filterSemestersForCurrent(loaded.curriculum.semesters)
    const existing = await entry.cache.load()
    await entry.cache.save({
      regId: loaded.regId,
      coursesUrl: loaded.coursesUrl,
      fetchedAt: new Date().toISOString(),
      semesters,
      sections: existing?.sections ?? {}
    })
    entry.regId = loaded.regId
    entry.coursesUrl = loaded.coursesUrl
    entry.semesters = semesters
  }

  private async ensureData(entry: AccountEntry): Promise<void> {
    if (entry.semesters.length > 0) return
    await this.refreshData(entry)
  }

  private withSectionLock<T>(accountId: string, task: () => Promise<T>): Promise<T> {
    const previous = this.sectionQueues.get(accountId) ?? Promise.resolve()
    const next = previous.catch(() => undefined).then(task)
    this.sectionQueues.set(accountId, next)
    return next.finally(() => {
      if (this.sectionQueues.get(accountId) === next) this.sectionQueues.delete(accountId)
    })
  }

  /**
   * Mở/khôi phục phiên cho tác vụ đọc lớp. Tài khoản phụ đóng cửa sổ ẩn ngay sau đó
   * để không giữ nhiều Chromium window trong bộ nhớ.
   */
  private async withSession<T>(entry: AccountEntry, task: () => Promise<T>): Promise<T> {
    const state = await entry.sessionStore.load()
    if (!state) {
      throw new AutomationError(
        'session',
        `${entry.name}: phiên đăng nhập đã hết hạn. Vui lòng thêm lại tài khoản.`
      )
    }
    await entry.session.restoreState(state)
    try {
      return await task()
    } finally {
      if (!entry.current && !entry.keepAlive) await entry.session.close().catch(() => undefined)
    }
  }

  /** Đăng xuất phiên hiện tại nhưng giữ tài khoản + cache để dùng offline. */
  async logoutCurrent(): Promise<void> {
    const entry = await this.ensureCurrent()
    if (!entry) return
    this.prefetchStops.add(entry.id)
    try {
      await this.withSectionLock(entry.id, async () => {
        await entry.session.logout().catch(() => undefined)
        await entry.sessionStore.clear()
        await entry.session.close().catch(() => undefined)
      })
    } finally {
      this.prefetchStops.delete(entry.id)
    }
  }

  /**
   * Trả sections từ cache nếu đủ; chỉ mở phiên khi còn môn chưa có dữ liệu.
   * Nhờ vậy xếp lịch/đăng ký không phải chờ tải nền các học kỳ khác.
   */
  private async sectionsFor(
    entry: AccountEntry,
    courses: string[]
  ): Promise<Record<string, Section[]>> {
    const cached = await entry.cache.load()
    const result: Record<string, Section[]> = {}
    const missing: string[] = []
    for (const code of courses) {
      const cachedSections = cached?.sections[code]
      if (cachedSections !== undefined) result[code] = cachedSections
      else missing.push(code)
    }
    // Cache đủ thì trả ngay, không xếp hàng sau tác vụ tải nền học kỳ khác.
    if (missing.length === 0) return result
    return this.withSectionLock(entry.id, async () => {
      const loaded = await this.withSession(entry, () =>
        new SectionsService(entry.cache, entry.session, entry.sessionStore).loadForCourses(missing)
      )
      return { ...result, ...loaded }
    })
  }

  /** Dùng chung cho solver hiện tại và teacher options để tránh tải section song song. */
  async loadSectionsForCurrent(coursesInput: unknown): Promise<Record<string, Section[]>> {
    const entry = await this.ensureCurrent()
    if (!entry) throw new AutomationError('session', 'Chưa đăng nhập. Vui lòng đăng nhập lại.')
    await this.ensureData(entry)
    const known = new Set(
      entry.semesters.flatMap((semester) => semester.courses.map((course) => course.code))
    )
    const courses = this.normalizeCourses(coursesInput, known)
    if (courses.length === 0) return {}
    return this.sectionsFor(entry, courses)
  }

  /**
   * Tải lớp của các môn còn mở. Mặc định chỉ học kỳ hiện tại; `allSemesters`
   * dùng sau đăng nhập để tải nền đủ dữ liệu cho các học kỳ.
   */
  async prefetchEntry(
    entry: AccountEntry,
    semesterName?: string,
    allSemesters = false
  ): Promise<{
    total: number
    loaded: number
    semester?: string
    noClasses: string[]
    failed: string[]
    warnings: string[]
    stopped?: boolean
  }> {
    return this.withSectionLock(entry.id, async () => {
      await this.ensureData(entry)
      const scope = allSemesters
        ? entry.semesters
        : semesterName
          ? entry.semesters.filter((item) => item.name === semesterName)
          : entry.semesters.slice(0, 1)
      const semester = scope[0]
      const scopeCourses = scope.flatMap((item) => item.courses)
      const codes = [
        ...new Set(
          scopeCourses.filter((course) => course.status === 'open').map((course) => course.code)
        )
      ]
      if (codes.length === 0) {
        return { total: 0, loaded: 0, noClasses: [], failed: [], warnings: [] }
      }
      let stopped = false
      const sections = await this.withSession(entry, () =>
        new SectionsService(entry.cache, entry.session, entry.sessionStore).loadForCourses(
          codes,
          () => {
            const shouldStop = this.prefetchStops.has(entry.id)
            if (shouldStop) stopped = true
            return shouldStop
          }
        )
      )
      const latest = await entry.cache.load()
      const nameOf = new Map(scopeCourses.map((course) => [course.code, course.name]))
      const noClasses: string[] = []
      const failed: string[] = []
      let loaded = 0
      for (const code of codes) {
        if ((sections[code]?.length ?? 0) > 0) {
          loaded += 1
          continue
        }
        // Bị dừng để ưu tiên đăng ký: không coi là lỗi.
        if (stopped && latest?.sections[code] === undefined) continue
        const name = nameOf.get(code) ?? code
        // Có entry [] trong cache nghĩa là modal đã mở thành công nhưng không có lớp.
        if (latest?.sections[code] !== undefined) noClasses.push(name)
        else failed.push(name)
      }
      return {
        total: codes.length,
        loaded,
        semester: allSemesters ? 'tất cả học kỳ' : semester?.name,
        noClasses,
        failed,
        warnings: failed.map((name) => `Không tải được lớp của ${name}.`),
        stopped
      }
    })
  }

  async bootstrapCurrent(refresh: boolean): Promise<BootstrapResult> {
    const entry = await this.ensureCurrent()
    if (!entry) {
      return { ok: false, message: 'Chưa đăng nhập. Vui lòng đăng nhập lại để tải dữ liệu.' }
    }
    const warnings: string[] = []
    if (refresh) {
      try {
        await this.withSectionLock(entry.id, () => this.refreshData(entry))
      } catch (error) {
        if (error instanceof AutomationError && error.code === 'session') {
          return { ok: false, message: error.message, sessionExpired: true }
        }
        const cached = await entry.cache.load()
        if (!cached) {
          return {
            ok: false,
            notOpen: error instanceof AutomationError && error.code === 'not-open',
            message: errorMessage(error)
          }
        }
        entry.regId = cached.regId
        entry.coursesUrl = cached.coursesUrl
        entry.semesters = filterSemestersForCurrent(cached.semesters)
        warnings.push(errorMessage(error))
      }
    } else {
      try {
        await this.ensureData(entry)
      } catch (error) {
        if (error instanceof AutomationError && error.code === 'session') {
          return { ok: false, message: error.message, sessionExpired: true }
        }
        const cached = await entry.cache.load()
        if (!cached) {
          return {
            ok: false,
            notOpen: error instanceof AutomationError && error.code === 'not-open',
            message: errorMessage(error)
          }
        }
        entry.regId = cached.regId
        entry.coursesUrl = cached.coursesUrl
        entry.semesters = filterSemestersForCurrent(cached.semesters)
        warnings.push(errorMessage(error))
      }
    }

    try {
      const prefetched = await this.prefetchEntry(entry)
      return {
        ok: true,
        account: this.info(entry),
        total: prefetched.total,
        loaded: prefetched.loaded,
        semester: prefetched.semester,
        warnings: [...warnings, ...prefetched.warnings],
        noClasses: prefetched.noClasses,
        failed: prefetched.failed
      }
    } catch (error) {
      if (error instanceof AutomationError && error.code === 'session') {
        return { ok: false, message: error.message, sessionExpired: true }
      }
      return {
        ok: true,
        account: this.info(entry),
        total: 0,
        loaded: 0,
        semester: entry.semesters[0]?.name ?? 'học kỳ hiện tại',
        warnings: [...warnings, errorMessage(error)]
      }
    }
  }

  /**
   * Tải nốt các học kỳ còn lại sau khi người dùng đã vào app.
   * Giữ phiên đăng nhập để có thể tự đăng ký ngay sau khi xếp lịch.
   */
  async prefetchRemaining(): Promise<BootstrapResult> {
    const entry = await this.ensureCurrent()
    if (!entry) {
      return { ok: false, message: 'Chưa đăng nhập. Vui lòng đăng nhập lại để tải dữ liệu.' }
    }
    try {
      const prefetched = await this.prefetchEntry(entry, undefined, true)
      return {
        ok: true,
        account: this.info(entry),
        total: prefetched.total,
        loaded: prefetched.loaded,
        semester: prefetched.semester,
        warnings: prefetched.warnings,
        noClasses: prefetched.noClasses,
        failed: prefetched.failed,
        stopped: prefetched.stopped
      }
    } catch (error) {
      if (error instanceof AutomationError && error.code === 'session') {
        return { ok: false, message: error.message, sessionExpired: true }
      }
      return {
        ok: true,
        account: this.info(entry),
        total: 0,
        loaded: 0,
        semester: 'các học kỳ còn lại',
        warnings: [errorMessage(error)]
      }
    }
  }

  /** Tải nền các học kỳ còn lại cho một tài khoản Học chung vừa thêm. */
  async prefetchAccountRemaining(accountId: string): Promise<BootstrapResult> {
    if (!SAFE_ACCOUNT_ID.test(accountId)) {
      return { ok: false, message: 'Mã tài khoản không hợp lệ.' }
    }
    const entry = this.accounts.get(accountId)
    if (!entry) return { ok: false, message: 'Không tìm thấy tài khoản trong nhóm.' }
    try {
      const current = await this.prefetchEntry(entry)
      if (current.stopped) {
        return {
          ok: true,
          account: this.info(entry),
          total: current.total,
          loaded: current.loaded,
          semester: current.semester,
          warnings: current.warnings,
          noClasses: current.noClasses,
          failed: current.failed,
          stopped: true
        }
      }
      const prefetched = await this.prefetchEntry(entry, undefined, true)
      return {
        ok: true,
        account: this.info(entry),
        total: prefetched.total,
        loaded: prefetched.loaded,
        semester: prefetched.semester,
        warnings: prefetched.warnings,
        noClasses: prefetched.noClasses,
        failed: prefetched.failed,
        stopped: prefetched.stopped
      }
    } catch (error) {
      return {
        ok: false,
        message: errorMessage(error),
        sessionExpired: error instanceof AutomationError && error.code === 'session'
      }
    }
  }

  async ensureAccount(id: string): Promise<EnsureAccountResult> {
    if (!SAFE_ACCOUNT_ID.test(id)) return { ok: false, message: 'Mã tài khoản không hợp lệ.' }
    const entry = id === 'current' ? await this.ensureCurrent() : this.accounts.get(id)
    if (!entry) return { ok: false, message: 'Không tìm thấy tài khoản trong nhóm.' }
    try {
      await this.ensureData(entry)
      return { ok: true, account: this.info(entry) }
    } catch (error) {
      return { ok: false, message: errorMessage(error) }
    }
  }

  async removeAccount(id: string): Promise<boolean> {
    if (id === 'current' || !SAFE_ACCOUNT_ID.test(id)) return false
    const entry = this.accounts.get(id)
    if (!entry) return false
    this.accounts.delete(id)
    await entry.session.close().catch(() => undefined)
    await rm(entry.accountDir, { recursive: true, force: true }).catch(() => undefined)
    return true
  }

  /** Mở trang đăng ký của một tài khoản trong cửa sổ trình duyệt hiển thị. */
  async openRegistration(accountId?: string): Promise<{ ok: boolean; message?: string }> {
    const entry = accountId
      ? accountId === 'current'
        ? await this.ensureCurrent()
        : this.accounts.get(accountId)
      : await this.ensureCurrent()
    if (!entry) return { ok: false, message: 'Không tìm thấy tài khoản để mở đăng ký.' }
    this.prefetchStops.add(entry.id)
    try {
      return await this.withSectionLock(entry.id, async () => {
        const state = await entry.sessionStore.load()
        if (!state) {
          return {
            ok: false,
            message:
              'Tài khoản chưa có phiên đăng nhập. Hãy đăng nhập lại (hoặc xoá và thêm lại tài khoản nhóm) rồi thử lại.'
          }
        }
        await entry.session.restoreState(state)
        const url = entry.coursesUrl || (entry.regId ? buildCoursesUrl(entry.regId) : '')
        if (!url) return { ok: false, message: 'Chưa có mã đợt đăng ký của tài khoản này.' }
        await entry.session.goto(url)
        await entry.session.show()
        return { ok: true }
      })
    } catch (error) {
      return { ok: false, message: errorMessage(error) }
    } finally {
      this.prefetchStops.delete(entry.id)
    }
  }

  /** Tự bấm Đăng ký các lớp đã chọn trên trang courses của tài khoản. */
  async autoRegister(
    accountId: string | undefined,
    targetsInput: unknown
  ): Promise<RegisterResponse> {
    const targets = this.sanitizeRegisterTargets(targetsInput)
    if (targets.length === 0) {
      return { ok: false, results: [], message: 'Không có lớp hợp lệ để đăng ký.' }
    }
    const entry = accountId
      ? accountId === 'current'
        ? await this.ensureCurrent()
        : this.accounts.get(accountId)
      : await this.ensureCurrent()
    if (!entry) {
      return { ok: false, results: [], message: 'Không tìm thấy tài khoản để đăng ký.' }
    }
    this.prefetchStops.add(entry.id)
    try {
      return await this.withSectionLock(entry.id, async () => {
        const state = await entry.sessionStore.load()
        if (!state) {
          return {
            ok: false,
            results: [],
            message:
              'Tài khoản chưa có phiên đăng nhập. Hãy đăng nhập lại (hoặc xoá và thêm lại tài khoản nhóm) rồi thử lại.'
          }
        }
        await entry.session.restoreState(state)
        const url = entry.coursesUrl || (entry.regId ? buildCoursesUrl(entry.regId) : '')
        if (!url) {
          return { ok: false, results: [], message: 'Chưa có mã đợt đăng ký của tài khoản này.' }
        }
        await entry.session.goto(url)
        await entry.session.show()
        const results = await new RegistrationService(entry.session).run(targets)
        return {
          ok: results.every((item) => item.ok),
          results,
          message: results.some((item) => !item.ok)
            ? 'Một số lớp chưa đăng ký được; xem chi tiết bên dưới.'
            : 'Đã bấm Đăng ký cho tất cả lớp đã chọn. Hãy kiểm tra lại trên trang Vimaru.'
        }
      })
    } catch (error) {
      return { ok: false, results: [], message: errorMessage(error) }
    } finally {
      this.prefetchStops.delete(entry.id)
    }
  }

  private sanitizeRegisterTargets(value: unknown): RegisterTarget[] {
    if (!Array.isArray(value)) return []
    const seen = new Set<string>()
    const targets: RegisterTarget[] = []
    for (const item of value.slice(0, 20)) {
      if (!item || typeof item !== 'object') continue
      const candidate = item as Partial<RegisterTarget>
      const courseCode = typeof candidate.courseCode === 'string' ? candidate.courseCode.trim() : ''
      const sectionId = typeof candidate.sectionId === 'string' ? candidate.sectionId.trim() : ''
      if (!courseCode || !sectionId) continue
      const key = `${courseCode}|${sectionId}|${candidate.cohort ?? ''}`
      if (seen.has(key)) continue
      seen.add(key)
      const components: RegisterComponent[] = []
      if (Array.isArray(candidate.components)) {
        for (const component of candidate.components.slice(0, 20)) {
          if (!component || typeof component !== 'object') continue
          const componentId =
            typeof (component as { sectionId?: unknown }).sectionId === 'string'
              ? (component as { sectionId: string }).sectionId.trim()
              : ''
          if (!componentId) continue
          const cohort = (component as { cohort?: unknown }).cohort
          components.push({
            sectionId: componentId,
            cohort: typeof cohort === 'string' ? cohort : undefined
          })
        }
      }
      targets.push({
        courseCode,
        courseName:
          typeof candidate.courseName === 'string' ? candidate.courseName.trim() : undefined,
        sectionId,
        cohort: typeof candidate.cohort === 'string' ? candidate.cohort : undefined,
        components
      })
    }
    return targets
  }

  async getBlocked(id: string): Promise<Block[]> {
    const entry = await (id === 'current' ? this.ensureCurrent() : this.entryFor(id))
    if (!entry) return []
    if (!entry.regId) await this.ensureData(entry)
    return sanitizeBlocked(await entry.blockedStore.load(entry.regId))
  }

  async saveBlocked(id: string, cells: unknown): Promise<boolean> {
    if (!SAFE_ACCOUNT_ID.test(id)) return false
    const entry = await (id === 'current' ? this.ensureCurrent() : this.entryFor(id))
    if (!entry) return false
    if (!entry.regId) await this.ensureData(entry)
    await entry.blockedStore.save(entry.regId, sanitizeBlocked(cells))
    return true
  }

  async solveJoint(payload: JointSolvePayload): Promise<JointSolveResponse> {
    if (!payload || !Array.isArray(payload.users) || payload.users.length === 0) {
      return { ok: false, message: 'Chưa có tài khoản nào cần xếp lịch.' }
    }
    if (payload.users.length > 8) {
      return { ok: false, message: 'Chỉ hỗ trợ tối đa 8 tài khoản mỗi lần xếp lịch.' }
    }
    await this.ensureCurrent()

    const seen = new Set<string>()
    const jointUsers: JointUserInput[] = []
    const courseNames: Record<string, string> = {}

    for (const request of payload.users) {
      if (!SAFE_ACCOUNT_ID.test(request.accountId) || seen.has(request.accountId)) {
        return { ok: false, message: 'Danh sách tài khoản không hợp lệ hoặc bị trùng.' }
      }
      seen.add(request.accountId)
      const entry =
        request.accountId === 'current'
          ? await this.ensureCurrent()
          : this.accounts.get(request.accountId)
      if (!entry) return { ok: false, message: 'Không tìm thấy tài khoản trong nhóm.' }

      try {
        await this.ensureData(entry)
        const known = new Set(
          entry.semesters.flatMap((semester) => semester.courses.map((c) => c.code))
        )
        const courses = this.normalizeCourses(request.courses, known)
        if (courses.length === 0) {
          return {
            ok: false,
            message: `${entry.name} chưa chọn môn học hợp lệ để xếp lịch.`,
            suggestions: ['Chọn môn cho từng người trước khi xếp lịch chung.']
          }
        }

        const status: Record<string, CourseStatus> = {}
        const sportCourses: string[] = []
        for (const semester of entry.semesters) {
          for (const course of semester.courses) {
            status[course.code] = course.status
            courseNames[course.code] = course.name
            if (groupOf(course) === SPORTS_GROUP) sportCourses.push(course.code)
          }
        }

        const sections: Record<string, Section[]> = await this.sectionsFor(entry, courses)

        jointUsers.push({
          id: entry.id,
          name: entry.name,
          courses,
          sections,
          blocked: sanitizeBlocked(request.blocked),
          status,
          sportCourses: [...new Set(sportCourses)],
          teacherPreferences: sanitizeTeacherPreferences(
            request.teacherPreferences,
            new Set(courses)
          )
        })
      } catch (error) {
        return {
          ok: false,
          message: `${entry.name}: ${errorMessage(error)}`,
          suggestions: ['Đăng nhập lại tài khoản này', 'Kiểm tra dữ liệu học kỳ của tài khoản']
        }
      }
    }

    const result = solveJoint(jointUsers)
    if (!result.ok || !result.plan) {
      return {
        ok: false,
        message: result.reason ?? 'Không tạo được lịch chung.',
        suggestions: result.suggestions
      }
    }

    result.plan.shared = result.plan.shared.map((course) => ({
      ...course,
      courseName: courseNames[course.courseCode]
    }))
    return { ok: true, plan: result.plan }
  }

  private normalizeCourses(value: unknown, known: Set<string>): string[] {
    if (!Array.isArray(value)) return []
    return [
      ...new Set(
        value.filter(
          (code): code is string =>
            typeof code === 'string' && SAFE_CODE.test(code) && known.has(code)
        )
      )
    ]
  }

  async teacherOptions(id: string, coursesInput: unknown): Promise<TeacherOptionsResult> {
    if (!SAFE_ACCOUNT_ID.test(id)) {
      return { ok: false, options: {}, message: 'Mã tài khoản không hợp lệ.' }
    }
    const entry = id === 'current' ? await this.ensureCurrent() : this.accounts.get(id)
    if (!entry) return { ok: false, options: {}, message: 'Không tìm thấy tài khoản trong nhóm.' }
    try {
      await this.ensureData(entry)
      const known = new Set(
        entry.semesters.flatMap((semester) => semester.courses.map((course) => course.code))
      )
      const courses = this.normalizeCourses(coursesInput, known)
      if (courses.length === 0) return { ok: true, options: {} }
      const sections = await this.sectionsFor(entry, courses)
      const options: Record<string, string[]> = {}
      for (const code of courses) {
        const teachers = new Set<string>()
        for (const section of sections[code] ?? []) {
          if (section.teacher?.trim()) teachers.add(section.teacher.trim())
          for (const component of section.components) {
            if (component.teacher?.trim()) teachers.add(component.teacher.trim())
          }
        }
        options[code] = [...teachers].sort((a, b) => a.localeCompare(b, 'vi'))
      }
      return { ok: true, options }
    } catch (error) {
      return {
        ok: false,
        options: {},
        message: `${entry.name}: ${errorMessage(error)}`,
        sessionExpired:
          entry.current && error instanceof AutomationError && error.code === 'session'
      }
    }
  }

  async closeAll(): Promise<void> {
    const sessions = [...this.accounts.values()].map((entry) => entry.session)
    this.accounts.clear()
    await Promise.all(sessions.map((session) => session.close().catch(() => undefined)))
  }
}
