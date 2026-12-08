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
