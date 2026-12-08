export type CourseStatus = 'passed' | 'notEligible' | 'open'

export interface Course {
  code: string
  name: string
  credits: number
  status: CourseStatus
  semester: string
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
