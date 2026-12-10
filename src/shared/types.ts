export type CourseStatus = 'passed' | 'notEligible' | 'open'

/** Loại học phần theo chương trình đào tạo. */
export type CourseKind = 'required' | 'elective'

export interface Course {
  code: string
  name: string
  credits: number
  status: CourseStatus
  semester: string
  kind: CourseKind
}

export interface SemesterCourses {
  name: string
  courses: Course[]
}

/** Một ô lịch: thứ (2..7) và danh sách tiết (1..10). */
export interface Block {
  day: number
  periods: number[]
  room?: string
  /** Ngày bắt đầu áp dụng (yyyy-mm-dd), lấy từ "Từ ngày ...". */
  startDate?: string
  /** Ngày kết thúc áp dụng (yyyy-mm-dd), lấy từ "đến ngày ...". */
  endDate?: string
}

export interface SectionComponent {
  name: string
  cohort?: string
  blocks: Block[]
  teacher?: string
  capacity?: number
  enrolled?: number
  full: boolean
}

/** Lớp học phần đã gộp bundle (Lý thuyết + TH). */
export interface Section {
  id: string
  courseCode: string
  name: string
  cohorts: string[]
  blocks: Block[]
  components: SectionComponent[]
  teacher?: string
  capacity?: number
  enrolled?: number
  full: boolean
}

/** Dữ liệu một kỳ/đợt đã chuẩn hoá để lưu cache cục bộ. */
export interface SemesterCache {
  regId: string
  coursesUrl: string
  fetchedAt: string
  semesters: SemesterCourses[]
  sections: Record<string, Section[]>
}

export interface CacheEnvelope {
  schemaVersion: number
  data: SemesterCache
}

/** Lựa chọn giảng viên theo môn (tên giảng viên từ dữ liệu lớp). */
export interface TeacherPreference {
  prefer: string[]
  avoid: string[]
}

export type TeacherPreferences = Record<string, TeacherPreference>
