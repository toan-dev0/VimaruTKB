import type { BrowserSession } from '../automation/browserSession'
import { AutomationError } from '../automation/errors'
import { VIMARU_ORIGIN } from '../automation/types'
import { groupOf } from '@shared/courseGroups'
import type { Course, CourseKind, CourseStatus, SemesterCourses } from '@shared/types'

export function looksLikeLoginPage(html: string): boolean {
  return /id=["']name["']/i.test(html) && /type=["']password["']/i.test(html)
}

function looksLikeAccessNotice(html: string): boolean {
  return /dktt-notice-title|Chưa thể truy cập đăng ký học phần|Đang kiểm tra quyền đăng ký/i.test(
    html
  )
}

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
  return decodeEntities(value.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' '))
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
  html: string
}

interface ParsedTable {
  index: number
  rows: Cell[][]
}

function extractTables(html: string): ParsedTable[] {
  const tables: ParsedTable[] = []
  for (const table of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    const index = table.index ?? 0
    const inner = table[1] ?? ''
    const rows: Cell[][] = []
    for (const row of inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...(row[1] ?? '').matchAll(/<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/gi)].map(
        (cell) => {
          const attributes = cell[1] ?? ''
          const html = cell[2] ?? ''
          return { text: stripTags(html), html: `${attributes} ${html}` }
        }
      )
      if (cells.length > 0) rows.push(cells)
    }
    tables.push({ index, rows })
  }
  return tables
}

interface ColumnMap {
  code: number
  name: number
  credits: number
  status: number
}

function detectColumns(rows: Cell[][]): ColumnMap | null {
  for (const row of rows) {
    const headers = row.map((cell) => cell.text.toLowerCase().trim())
    const code = headers.findIndex((h) => h === '#' || h.includes('mã'))
    const name = headers.findIndex(
      (h) => h.includes('học phần') || h.includes('tên môn') || h === 'tên'
    )
    const credits = headers.findIndex((h) => h.includes('tín chỉ') || h.includes('tcht'))
    const status = headers.findIndex((h) => h.includes('trạng thái') || h.includes('kết quả'))
    // Bảng chương trình đào tạo có cột trạng thái; bảng "Kết quả đăng ký" thì không.
    if (code >= 0 && name >= 0 && status >= 0) {
      return { code, name, credits, status }
    }
  }
  return null
}

function parseCredits(value: string | undefined): number {
  const match = (value ?? '').match(/\d+/)
  return match ? Number.parseInt(match[0], 10) : 0
}

function semesterLabel(raw: string): string | null {
  const match = raw.match(/học\s*k[ỳy]\s*(\d+)/i)
  return match?.[1] ? `HỌC KỲ ${match[1]}` : null
}

function isSemesterRow(row: Cell[]): string | null {
  const nonEmpty = row.map((cell) => cell.text.trim()).filter(Boolean)
  if (nonEmpty.length !== 1) return null
  return semesterLabel(nonEmpty[0] ?? '')
}

function hasClass(html: string, className: string): boolean {
  for (const match of html.matchAll(/\bclass=["']([^"']*)["']/gi)) {
    if ((match[1] ?? '').split(/\s+/).includes(className)) return true
  }
  return false
}

/**
 * Vimaru tô màu tên học phần để phân loại:
 * - `text-warning`: học phần tự chọn (kể cả "Dự lễ trao bằng");
 * - `text-primary`: nhóm thể thao (chọn 1);
 * - `text-dark-75` hoặc không có lớp: học phần bắt buộc.
 */
function kindOf(code: string, name: string, nameHtml: string): CourseKind {
  if (groupOf({ code, name })) return 'elective'
  if (hasClass(nameHtml, 'text-warning')) return 'elective'
  return 'required'
}

/**
 * Parse chương trình theo từng nhóm Học kỳ n và trạng thái.
 * Không phụ thuộc cứng thứ tự cột: nhận diện theo tiêu đề bảng thật
 * ('#', 'Học phần', 'TCHT', 'Trạng thái').
 */
export function parseCurriculum(html: string): CurriculumResult {
  const registrationOpen = extractRegId(html) !== null || /registration/i.test(html)
  const order: string[] = []
  const bySemester = new Map<string, Course[]>()

  for (const table of extractTables(html)) {
    const columns = detectColumns(table.rows)
    if (!columns) continue

    const before = html.slice(0, table.index)
    const markers = [...before.matchAll(/học\s*k[ỳy]\s*(\d+)/gi)]
    const lastMarker = markers.at(-1)?.[1]
    let currentSemester: string | null = lastMarker ? `HỌC KỲ ${lastMarker}` : null
    for (const row of table.rows) {
      const group = isSemesterRow(row)
      if (group) {
        currentSemester = group
        continue
      }
      const code = (row[columns.code]?.text ?? '').trim()
      const name = (row[columns.name]?.text ?? '').trim()
      if (!code || !name) continue
      if (/^(#|mã( môn)?)$/i.test(code) || /^(tên( môn)?|học phần)$/i.test(name)) continue
      const semester = currentSemester ?? 'HỌC KỲ hiện tại'
      if (!bySemester.has(semester)) {
        bySemester.set(semester, [])
        order.push(semester)
      }
      bySemester.get(semester)?.push({
        code,
        name,
        credits: parseCredits(row[columns.credits]?.text),
        status: toStatus(row[columns.status]?.text ?? ''),
        semester,
        kind: kindOf(code, name, row[columns.name]?.html ?? '')
      })
    }
  }

  // Dự phòng cho trang có tiêu đề học kỳ nằm ngoài bảng (mẫu cũ/đơn giản).
  if (order.length === 0) {
    const marker = /học\s*k[ỳy]\s*(\d+)[\s\S]*?(<table\b[\s\S]*?<\/table>)/gi
    for (const match of html.matchAll(marker)) {
      const semester = `HỌC KỲ ${match[1]}`
      const tables = extractTables(match[2] ?? '')
      for (const table of tables) {
        const columns = detectColumns(table.rows)
        if (!columns) continue
        for (const row of table.rows) {
          const code = (row[columns.code]?.text ?? '').trim()
          const name = (row[columns.name]?.text ?? '').trim()
          if (!code || !name || /^#$/i.test(code)) continue
          if (!bySemester.has(semester)) {
            bySemester.set(semester, [])
            order.push(semester)
          }
          bySemester.get(semester)?.push({
            code,
            name,
            credits: parseCredits(row[columns.credits]?.text),
            status: toStatus(row[columns.status]?.text ?? ''),
            semester,
            kind: kindOf(code, name, row[columns.name]?.html ?? '')
          })
        }
      }
    }
  }

  const semesters: SemesterCourses[] = order.map((name) => ({
    name,
    courses: bySemester.get(name) ?? []
  }))
  return { registrationOpen, semesters }
}

export interface LoadedCurriculum {
  regId: string
  coursesUrl: string
  curriculum: CurriculumResult
}

export type CurriculumReadSession = Pick<BrowserSession, 'readPage'>

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Đọc link đăng ký động rồi tải trang courses và parse chương trình. */
export async function loadCurriculum(session: CurriculumReadSession): Promise<LoadedCurriculum> {
  const home = await session.readPage(
    `${VIMARU_ORIGIN}/`,
    'a[href*="registration"], #name, .dktt-notice, #dktt-notice-title'
  )
  if (looksLikeLoginPage(home)) {
    throw new AutomationError('session', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  }
  if (looksLikeAccessNotice(home)) {
    throw new AutomationError(
      'not-open',
      'Vimaru đang báo "Chưa thể truy cập đăng ký học phần". Bạn vẫn có thể vào app và bấm Cập nhật lịch khi đến đợt.'
    )
  }
  const regId = extractRegId(home)
  if (!regId) {
    throw new AutomationError(
      'not-open',
      'Chưa tới đợt đăng ký (chưa thấy link "Đăng ký học phần"). Bạn vẫn có thể vào app và bấm Cập nhật lịch khi đến đợt.'
    )
  }

  const coursesUrl = buildCoursesUrl(regId)
  let html = await session.readPage(
    coursesUrl,
    'table, .course-list, .dktt-notice, #dktt-notice-title'
  )
  if (looksLikeLoginPage(html)) {
    throw new AutomationError('session', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  }
  if (looksLikeAccessNotice(html)) {
    throw new AutomationError(
      'not-open',
      'Vimaru đang báo "Chưa thể truy cập đăng ký học phần". Bạn vẫn có thể vào app và bấm Cập nhật lịch khi đến đợt.'
    )
  }
  let curriculum = parseCurriculum(html)
  // Blazor có thể render bảng sau khi trang đã tải: chờ thêm và đọc lại có giới hạn.
  for (let attempt = 0; attempt < 3 && curriculum.semesters.length === 0; attempt += 1) {
    await delay(500)
    html = await session.readPage(
      coursesUrl,
      'table, .course-list, .dktt-notice, #dktt-notice-title'
    )
    if (looksLikeAccessNotice(html)) {
      throw new AutomationError(
        'not-open',
        'Vimaru đang báo "Chưa thể truy cập đăng ký học phần". Bạn vẫn có thể vào app và bấm Cập nhật lịch khi đến đợt.'
      )
    }
    curriculum = parseCurriculum(html)
  }
  if (curriculum.semesters.length === 0) {
    throw new AutomationError(
      'not-open',
      'Chưa mở đợt đăng ký hoặc chưa đọc được danh sách môn. Bạn vẫn có thể vào app và bấm Cập nhật lịch khi đến đợt.'
    )
  }

  return { regId, coursesUrl, curriculum }
}
