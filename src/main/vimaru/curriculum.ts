import type { BrowserSession } from '../automation/browserSession'
import { AutomationError } from '../automation/errors'
import { VIMARU_ORIGIN } from '../automation/types'
import type { Course, CourseStatus, SemesterCourses } from '@shared/types'

export interface CurriculumResult {
  registrationOpen: boolean
  semesters: SemesterCourses[]
}

/** Trích regId động từ link "Đăng ký học phần" (không hardcode). */
export function extractRegId(html: string): string | null {
  const anchors = html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)
  for (const anchor of anchors) {
    const href = anchor[1] ?? ''
    const text = stripTags(anchor[2] ?? '').toLowerCase()
    if (!/registration/i.test(href)) continue
    if (text.includes('đăng ký học phần') || /registration\/[^/]+\/courses/i.test(href)) {
      const match = href.match(/registration\/([^/?#]+)/i)
      if (match?.[1]) return decodeURIComponent(match[1])
    }
  }
  return null
}

export function buildCoursesUrl(regId: string): string {
  return `${VIMARU_ORIGIN}/registration/${encodeURIComponent(regId)}/courses`
}

function stripTags(value: string): string {
  return decodeEntities(value.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
}

function toStatus(text: string): CourseStatus {
  const normalized = text.toLowerCase()
  if (normalized.includes('đã đạt')) return 'passed'
  if (normalized.includes('không đủ')) return 'notEligible'
  return 'open'
}

interface Cell {
  text: string
}

function extractRows(html: string): Cell[][] {
  const rows: Cell[][] = []
  const rowMatches = html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)
  for (const row of rowMatches) {
    const inner = row[1] ?? ''
    const cells = [...inner.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => ({
      text: stripTags(cell[1] ?? '')
    }))
    if (cells.length > 0) rows.push(cells)
  }
  return rows
}

interface ColumnMap {
  code: number
  name: number
  credits: number
  status: number
}

function detectColumns(rows: Cell[][]): ColumnMap | null {
  for (const row of rows) {
    const headers = row.map((cell) => cell.text.toLowerCase())
    const code = headers.findIndex((h) => h.includes('mã') || h.includes('mã'))
    const name = headers.findIndex((h) => h.includes('tên') || h.includes('tên môn'))
    const credits = headers.findIndex((h) => h.includes('tín chỉ') || h.includes('tc'))
    const status = headers.findIndex((h) => h.includes('trạng thái') || h.includes('kết quả'))
    if (code >= 0 && name >= 0) {
      return {
        code,
        name,
        credits: credits >= 0 ? credits : -1,
        status: status >= 0 ? status : -1
      }
    }
  }
  return null
}

function parseCredits(value: string | undefined): number {
  const match = (value ?? '').match(/\d+/)
  return match ? Number.parseInt(match[0], 10) : 0
}

function isHeaderLike(cell: Cell): boolean {
  return /mã|tên|tín chỉ|trạng thái/i.test(cell.text)
}

function parseCoursesFromChunk(html: string, semester: string): Course[] {
  const rows = extractRows(html)
  const columns = detectColumns(rows)
  if (!columns) return []
  const courses: Course[] = []
  for (const row of rows) {
    if (row.every((cell) => isHeaderLike(cell))) continue
    const code = (row[columns.code]?.text ?? '').trim()
    const name = (row[columns.name]?.text ?? '').trim()
    if (!code || !name) continue
    if (/^mã/i.test(code)) continue
    courses.push({
      code,
      name,
      credits: parseCredits(row[columns.credits]?.text),
      status: toStatus(row[columns.status]?.text ?? ''),
      semester
    })
  }
  return courses
}

/**
 * Parse chương trình theo từng nhóm HỌC KỲ n và trạng thái.
 * Không phụ thuộc cứng thứ tự cột: nhận diện theo tiêu đề bảng.
 */
export function parseCurriculum(html: string): CurriculumResult {
  const registrationOpen = extractRegId(html) !== null || /registration/i.test(html)
  const semesters: SemesterCourses[] = []

  const parts = html.split(/HỌC\s*K[ỲY]\s*(\d+)/gi)
  const hasHeadings = parts.length > 1

  if (hasHeadings) {
    for (let index = 1; index < parts.length; index += 2) {
      const semesterNumber = parts[index]
      const chunk = parts[index + 1] ?? ''
      const courses = parseCoursesFromChunk(chunk, `HỌC KỲ ${semesterNumber}`)
      if (courses.length > 0) {
        semesters.push({ name: `HỌC KỲ ${semesterNumber}`, courses })
      }
    }
  }

  if (semesters.length === 0) {
    const fallback = parseCoursesFromChunk(html, 'HỌC KỲ hiện tại')
    if (fallback.length > 0) semesters.push({ name: 'HỌC KỲ hiện tại', courses: fallback })
  }

  return { registrationOpen, semesters }
}

export interface LoadedCurriculum {
  regId: string
  coursesUrl: string
  curriculum: CurriculumResult
}

export type CurriculumReadSession = Pick<BrowserSession, 'readPage'>

/** Đọc link đăng ký động rồi tải trang courses và parse chương trình. */
export async function loadCurriculum(session: CurriculumReadSession): Promise<LoadedCurriculum> {
  const home = await session.readPage(`${VIMARU_ORIGIN}/`, 'a[href*="registration"], body')
  const regId = extractRegId(home)
  if (!regId) {
    throw new AutomationError(
      'structure',
      'Không tìm thấy link "Đăng ký học phần". Có thể chưa tới đợt đăng ký hoặc cấu trúc trang đã đổi.'
    )
  }

  const coursesUrl = buildCoursesUrl(regId)
  const html = await session.readPage(coursesUrl, 'table, .course-list, body')
  const curriculum = parseCurriculum(html)
  if (curriculum.semesters.length === 0) {
    throw new AutomationError(
      'structure',
      'Chưa mở đợt đăng ký hoặc không đọc được danh sách môn.'
    )
  }

  return { regId, coursesUrl, curriculum }
}
