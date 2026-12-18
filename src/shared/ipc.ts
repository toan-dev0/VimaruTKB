import type { Block, SemesterCache, SemesterCourses, TeacherPreferences } from './types'
import type { SectionChoice, SolveResult } from '../services/solver'
import type { JointPlan } from '../services/joint'

export const IpcChannels = {
  appPing: 'app:ping',
  appVersion: 'app:version',
  authLogin: 'auth:login',
  authRestore: 'auth:restore',
  authProgress: 'auth:progress',
  semesterGet: 'semester:get',
  semesterRefresh: 'semester:refresh',
  blockedGet: 'blocked:get',
  blockedSave: 'blocked:save',
  solveRun: 'solve:run',
  solveAlternatives: 'solve:alternatives',
  registrationOpen: 'registration:open',
  registrationAuto: 'registration:auto',
  receiptExport: 'receipt:export',
  icsExport: 'ics:export',
  imageExport: 'image:export',
  settingsGet: 'settings:get',
  settingsSetRemember: 'settings:set-remember',
  dataClear: 'data:clear',
  authAuto: 'auth:auto',
  authSwitch: 'auth:switch',
  accountsList: 'accounts:list',
  accountsAdd: 'accounts:add',
  accountsPrefetchRemaining: 'accounts:prefetch-remaining',
  accountsRemove: 'accounts:remove',
  accountsEnsure: 'accounts:ensure',
  accountBlockedGet: 'account:blocked:get',
  accountBlockedSave: 'account:blocked:save',
  jointSolve: 'joint:solve',
  teacherOptionsGet: 'teachers:options',
  accountTeacherOptionsGet: 'account:teachers:options',
  dataBootstrap: 'data:bootstrap',
  authExpired: 'auth:expired',
  donateGet: 'donate:get',
  donateRecord: 'donate:record-generation',
  donateDismiss: 'donate:dismiss',
  updateStatus: 'update:status',
  updateGet: 'update:get',
  updateCheck: 'update:check',
  updateInstall: 'update:install'
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]

export interface LoginCredentials {
  studentId: string
  password: string
}

export interface LoginResult {
  ok: boolean
  message?: string
}

export type LoginPhase = 'logging-in' | 'queue' | 'done'

export interface LoginProgress {
  phase: LoginPhase
  message: string
  queueState?: string
  position?: string
  detail?: string
}

export interface SemesterView {
  cache: SemesterCache | null
  stale: boolean
}

export interface RefreshResult {
  ok: boolean
  view: SemesterView
  message?: string
}

export interface SolvePayload {
  courses: string[]
  blocked: Block[]
  exclude?: string[]
  excludeLayoutKeys?: string[]
  distinctLayouts?: boolean
  teacherPreferences?: TeacherPreferences
}

export interface SolveResponse {
  ok: boolean
  result?: SolveResult
  message?: string
}

export interface AssignmentRef {
  courseCode: string
  sectionId: string
  cohort?: string
}

export interface AlternativesPayload {
  courses: string[]
  blocked: Block[]
  teacherPreferences?: TeacherPreferences
  assignments: AssignmentRef[]
}

export interface AlternativesResponse {
  ok: boolean
  options: Record<string, SectionChoice[]>
  message?: string
}

export interface ReceiptAssignmentPayload {
  courseCode: string
  sectionId: string
  cohort?: string
  blocks: Block[]
  teacher?: string
}

export interface RegisterComponent {
  sectionId: string
  cohort?: string
}

export interface RegisterTarget {
  courseCode: string
  courseName?: string
  sectionId: string
  cohort?: string
  components: RegisterComponent[]
}

export interface RegisterCourseResult {
  courseCode: string
  sectionId: string
  ok: boolean
  message?: string
}

export interface RegisterResponse {
  ok: boolean
  results: RegisterCourseResult[]
  message?: string
}

export interface ReceiptPayload {
  format: 'csv' | 'text'
  assignments: ReceiptAssignmentPayload[]
}

export interface ExportResult {
  ok: boolean
  path?: string
  message?: string
}

export interface IcsPayload {
  assignments: ReceiptAssignmentPayload[]
  startDate?: string
}

export interface CaptureRect {
  x: number
  y: number
  width: number
  height: number
  scrollX?: number
  scrollY?: number
}

export interface AccountInfo {
  id: string
  studentId: string
  name: string
  current: boolean
  regId: string
  semesters: SemesterCourses[]
}

export interface AccountsListResult {
  accounts: AccountInfo[]
}

export interface AddAccountResult {
  ok: boolean
  account?: AccountInfo
  reused?: boolean
  message?: string
}

export interface EnsureAccountResult {
  ok: boolean
  account?: AccountInfo
  message?: string
}

export interface AccountBlockedPayload {
  accountId: string
  cells: Block[]
}

export interface JointSolveUserPayload {
  accountId: string
  courses: string[]
  blocked: Block[]
  teacherPreferences?: TeacherPreferences
}

export interface JointSolvePayload {
  users: JointSolveUserPayload[]
}

export interface JointSolveResponse {
  ok: boolean
  plan?: JointPlan
  message?: string
  suggestions?: string[]
}

export interface BootstrapResult {
  ok: boolean
  account?: AccountInfo
  total?: number
  loaded?: number
  semester?: string
  message?: string
  warnings?: string[]
  noClasses?: string[]
  failed?: string[]
  sessionExpired?: boolean
  stopped?: boolean
  notOpen?: boolean
}

export interface TeacherOptionsResult {
  ok: boolean
  options: Record<string, string[]>
  message?: string
  sessionExpired?: boolean
}

export interface DonateStateView {
  generationCount: number
  lastNoticeAt: string | null
  dismissedForever: boolean
  threshold: number
  cooldownMs: number
}

export interface DonateRecordResult {
  shouldNotify: boolean
  state: DonateStateView
}

export type UpdateState =
  'idle' | 'latest' | 'checking' | 'downloading' | 'downloaded' | 'error' | 'disabled'

export interface UpdateStatus {
  state: UpdateState
  version?: string
  percent?: number
  message?: string
}

export interface SettingsView {
  rememberLogin: boolean
  keyringAvailable: boolean
}

export interface ClearResult {
  ok: boolean
  message?: string
}

export interface AppApi {
  ping: () => Promise<string>
  getVersion: () => Promise<string>
  login: (credentials: LoginCredentials) => Promise<LoginResult>
  restoreSession: () => Promise<boolean>
  getSemester: () => Promise<SemesterView>
  refreshSemester: () => Promise<RefreshResult>
  getBlocked: () => Promise<Block[]>
  saveBlocked: (cells: Block[]) => Promise<boolean>
  runSolver: (payload: SolvePayload) => Promise<SolveResponse>
  getSectionAlternatives: (payload: AlternativesPayload) => Promise<AlternativesResponse>
  openRegistration: (accountId?: string) => Promise<{ ok: boolean; message?: string }>
  autoRegister?: (
    accountId: string | undefined,
    targets: RegisterTarget[]
  ) => Promise<RegisterResponse>
  exportReceipt: (payload: ReceiptPayload) => Promise<ExportResult>
  exportIcs: (payload: IcsPayload) => Promise<ExportResult>
  exportImage: (rect: CaptureRect) => Promise<ExportResult>
  getSettings: () => Promise<SettingsView>
  setRememberLogin: (enabled: boolean) => Promise<SettingsView>
  clearData: () => Promise<ClearResult>
  autoLogin: () => Promise<LoginResult>
  switchAccount: () => Promise<{ ok: boolean; message?: string }>
  listAccounts: () => Promise<AccountsListResult>
  addAccount: (credentials: LoginCredentials) => Promise<AddAccountResult>
  prefetchAccountRemaining?: (accountId: string) => Promise<BootstrapResult>
  removeAccount: (accountId: string) => Promise<boolean>
  ensureAccount: (accountId: string) => Promise<EnsureAccountResult>
  getAccountBlocked: (accountId: string) => Promise<Block[]>
  saveAccountBlocked: (payload: AccountBlockedPayload) => Promise<boolean>
  solveJoint: (payload: JointSolvePayload) => Promise<JointSolveResponse>
  getTeacherOptions: (courses: string[]) => Promise<TeacherOptionsResult>
  getAccountTeacherOptions: (accountId: string, courses: string[]) => Promise<TeacherOptionsResult>
  bootstrapData: (options?: { refresh?: boolean; remaining?: boolean }) => Promise<BootstrapResult>
  onAuthExpired: (callback: () => void) => () => void
  onLoginProgress?: (callback: (progress: LoginProgress) => void) => () => void
  getDonateState: () => Promise<DonateStateView>
  recordDonationGeneration: () => Promise<DonateRecordResult>
  dismissDonationNotices: () => Promise<DonateStateView>
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void
  getUpdateStatus: () => Promise<UpdateStatus>
  checkForUpdates: () => Promise<UpdateStatus>
  installUpdate: () => Promise<void>
}
