import type { Course } from './types'

export const SPORTS_GROUP = 'sports'

const SPORT_NAME =
  /thể thao|thể dục|bơi|điền kinh|bóng chuyền|cầu lông|bóng rổ|bóng đá|bóng bàn|bóng ném|võ thuật|gym|fitness|chạy|cờ vua/i

/** Nhóm loại trừ lẫn nhau của môn (hiện tại: thể thao). */
export function groupOf(course: Pick<Course, 'code' | 'name'>): string | null {
  if (course.code.startsWith('27') || SPORT_NAME.test(course.name)) return SPORTS_GROUP
  return null
}
