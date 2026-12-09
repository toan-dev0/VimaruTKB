import { AutomationError } from '../automation/errors'
import type { BrowserSession } from '../automation/browserSession'
import type { Block, Section, SectionComponent } from '@shared/types'
import { parseLichAll } from '@shared/time'

export const COURSE_MODAL_SELECTOR = '.modal.show, .blazored-modal, [role="dialog"]'
export const MODAL_ROOT_SELECTOR = '.modal.show, .blazored-modal, [role="dialog"]'
export const COURSE_VIEW_BUTTON_SELECTOR =
  'a.btn.p-0.text-dark-75, a.btn.p-0.text-warning, a.btn.p-0.text-primary, a.btn.p-0, [data-action="view"], .view-sections, button.view'

const SECTION_TOKEN = /\(([A-Z]\d{2,4}(?:\.TH\d+)?)\)/i
const SECTION_EXACT = /^([A-Z]\d{2,4}(?:\.TH\d+)?)$/i
const SECTION_PARTS = /^([A-Z]\d{2,4})(?:\.TH(\d+))?$/i
const ACTION_LABEL = /^(đăng ký|hủy đăng ký|đổi lịch|xem|chi tiết)$/i

function stripTags(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, ' | ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

export const parseSchedules = parseLichAll

function parseRatio(cell: string | undefined): { enrolled?: number; capacity?: number } {
  const value = (cell ?? '').trim()
  const ratio = value.match(/^(\d+)\s*\/\s*(\d+)$/)
  if (ratio) return { enrolled: Number(ratio[1]), capacity: Number(ratio[2]) }
  const single = value.match(/^(\d+)$/)
  if (single) return { capacity: Number(single[1]) }
  return {}
}

function extractRows(html: string): string[][] {
  const rows: string[][] = []
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...(row[1] ?? '').matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) =>
      stripTags(cell[1] ?? '')
    )
    if (cells.length > 0) rows.push(cells)
  }
  return rows
}

interface SectionColumns {
  name: number
  schedule: number
  teacher: number
  capacity: number
}

function detectColumns(rows: string[][]): SectionColumns | null {
  for (const row of rows) {
    const headers = row.map((cell) => cell.toLowerCase().trim())
    const name = headers.findIndex((h) => h.includes('lớp học phần') || h === 'lớp')
    const schedule = headers.findIndex((h) => h.includes('thời gian') || h.includes('lịch'))
    const teacher = headers.findIndex((h) => h.includes('giảng viên'))
    const capacity = headers.findIndex((h) => h.includes('đã đk') || h.includes('sĩ số'))
    if (name >= 0 && schedule >= 0) return { name, schedule, teacher, capacity }
  }
  return null
}

function extractToken(text: string): string | null {
  const paren = text.match(SECTION_TOKEN)
  if (paren?.[1]) return paren[1].toUpperCase()
  const exact = text.trim().match(SECTION_EXACT)
  if (exact?.[1]) return exact[1].toUpperCase()
  return null
}

interface RawRow {
  token: string
  base: string
  cohort?: string
  blocks: Block[]
  teacher?: string
  capacity?: number
  enrolled?: number
  full: boolean
}

function toRawRow(cells: string[], columns: SectionColumns | null): RawRow | null {
  let nameCell: string | undefined
  if (columns) {
    nameCell = cells[columns.name]
  } else {
    nameCell = cells.find((cell) => extractToken(cell) !== null)
  }
  if (!nameCell) return null
  const token = extractToken(nameCell)
  if (!token) return null
  const parts = token.match(SECTION_PARTS)
  if (!parts?.[1]) return null
  const base = parts[1]
  const cohort = parts[2] ? `TH${parts[2]}` : undefined

  const scheduleText = columns ? (cells[columns.schedule] ?? '') : cells.join(' | ')
  const blocks = parseSchedules(scheduleText)
  const ratio = columns
    ? parseRatio(cells[columns.capacity])
    : parseRatio(
        cells.find((cell) => /^\d+\s*\/\s*\d+$/.test(cell.trim())) ??
          cells.find((cell) => /^\d+$/.test(cell.trim()))
      )

  let teacher: string | undefined
  if (columns && columns.teacher >= 0) {
    const value = (cells[columns.teacher] ?? '').trim()
    if (value && !ACTION_LABEL.test(value)) teacher = value
  }
  if (!teacher) {
    teacher = cells.find(
      (cell) =>
        extractToken(cell) === null &&
        !/Thứ\s*\d/i.test(cell) &&
        !/^\d+\s*(\/\s*\d+)?$/.test(cell.trim()) &&
        !ACTION_LABEL.test(cell.trim()) &&
        /[A-Za-zÀ-ỹ]/.test(cell) &&
        cell.trim().length <= 80
    )
  }

  const joined = cells.join(' | ')
  const full =
    /đầy|hết chỗ/i.test(joined) ||
    (ratio.enrolled !== undefined &&
      ratio.capacity !== undefined &&
      ratio.enrolled >= ratio.capacity)

  return {
    token,
    base,
    cohort,
    blocks,
    teacher,
    capacity: ratio.capacity,
    enrolled: ratio.enrolled,
    full
  }
}

function dedupeBlocks(blocks: Block[]): Block[] {
  const seen = new Map<string, Block>()
  for (const block of blocks) {
    const key = `${block.day}|${block.periods.join(',')}|${block.room ?? ''}`
    if (!seen.has(key)) seen.set(key, block)
  }
  return [...seen.values()]
}

/**
 * Parse modal danh sách lớp (chỉ xem). Gộp các dòng cùng Nxx thành bundle,
 * nhận diện nhóm thay thế TH1/TH2 và lớp có 2 buổi/tuần.
 */
export function parseSections(html: string, courseCode = ''): Section[] {
  const rows = extractRows(html)
  const columns = detectColumns(rows)
  const groups = new Map<string, RawRow[]>()
  let current: RawRow | null = null
  for (const cells of rows) {
    const raw = toRawRow(cells, columns)
    if (raw) {
      const list = groups.get(raw.base) ?? []
      list.push(raw)
      groups.set(raw.base, list)
      current = raw
      continue
    }
    // Dòng tiếp nối (đặc biệt môn thể thao): chỉ có ô lịch của buổi thứ 2/3.
    if (!current) continue
    const scheduleText =
      columns && cells[columns.schedule] !== undefined
        ? (cells[columns.schedule] ?? '')
        : (cells.find((cell) => /Thứ\s*\d/i.test(cell)) ??
          (cells.length === 1 ? (cells[0] ?? '') : ''))
    const extra = parseSchedules(scheduleText)
    if (extra.length > 0) {
      current.blocks = dedupeBlocks([...current.blocks, ...extra])
      current.full = current.full || /đầy|hết chỗ/i.test(cells.join(' '))
    }
  }

  const sections: Section[] = []
  for (const [base, groupRows] of groups) {
    const components: SectionComponent[] = groupRows.map((row) => ({
      name: row.token,
      cohort: row.cohort,
      blocks: row.blocks,
      teacher: row.teacher,
      capacity: row.capacity,
      enrolled: row.enrolled,
      full: row.full
    }))
    const main = groupRows.find((row) => !row.cohort) ?? groupRows[0]
    const cohorts = [...new Set(groupRows.map((row) => row.cohort).filter((c): c is string => !!c))]
    sections.push({
      id: base,
      courseCode,
      name: base,
      cohorts,
      blocks: dedupeBlocks(groupRows.flatMap((row) => row.blocks)),
      components,
      teacher: main?.teacher,
      capacity: main?.capacity,
      enrolled: main?.enrolled,
      full: main?.full ?? false
    })
  }
  return sections
}

const SAFE_COURSE_CODE = /^[A-Za-z0-9._-]{2,20}$/

export const MODAL_HTML_SCRIPT = `(function(){const m=document.querySelector(${JSON.stringify(
  MODAL_ROOT_SELECTOR
)});return m?m.outerHTML:''})()`

export const CONFLICT_FILTER_TEXT = 'Lọc lớp không trùng thời gian'

const DISABLE_CONFLICT_FILTER_SCRIPT =
  '(function(){' +
  'var m=document.querySelector(' +
  JSON.stringify(MODAL_ROOT_SELECTOR) +
  ');' +
  'if(!m)return false;' +
  'var hint=Array.prototype.slice.call(m.querySelectorAll("span,div")).find(function(el){return (el.textContent||"").indexOf(' +
  JSON.stringify(CONFLICT_FILTER_TEXT) +
  ')>=0});' +
  'var container=hint&&hint.parentElement?hint.parentElement:m;' +
  'var input=container.querySelector("input[type=checkbox]")||m.querySelector("input[type=checkbox]");' +
  'if(!input)return false;' +
  'if(input.checked){input.click();return true}' +
  'return false;' +
  '})()'

/** Tắt bộ lọc mặc định "Lọc lớp không trùng thời gian" để lấy đủ lớp/giảng viên. */
async function disableConflictFilter(session: SectionsReadSession): Promise<void> {
  try {
    const clicked = await session.eval<boolean>(DISABLE_CONFLICT_FILTER_SCRIPT)
    if (clicked) await sleep(350)
  } catch {
    // Không có bộ lọc/không bấm được: vẫn tiếp tục đọc dữ liệu hiện có.
  }
}

export type SectionsReadSession = Pick<BrowserSession, 'waitFor' | 'eval'>

/** Chỉ mở modal xem lớp của một môn; tuyệt đối không bấm Đăng ký/Đổi lịch/Hủy. */
export async function openCourseModal(
  session: SectionsReadSession,
  courseCode: string
): Promise<void> {
  if (!SAFE_COURSE_CODE.test(courseCode)) {
    throw new AutomationError('structure', 'Mã môn không hợp lệ.')
  }
  const script = `(function(){
    const code=${JSON.stringify(courseCode)};
    const rows=Array.from(document.querySelectorAll('tr')).filter(function(r){return r.textContent&&r.textContent.indexOf(code)>=0});
    let clicked=false;
    for(let i=0;i<rows.length;i+=1){
      const btn=rows[i].querySelector(${JSON.stringify(COURSE_VIEW_BUTTON_SELECTOR)});
      if(btn){btn.click();clicked=true;break}
    }
    if(!clicked)throw new Error('không thấy nút xem lớp của '+code);
    return true;
  })()`
  try {
    // Đóng modal cũ (nếu còn) trước khi mở môn mới.
    await closeCourseModal(session)
    await session.eval<boolean>(script)
    await session.waitFor(COURSE_MODAL_SELECTOR)
    await waitForModalCourse(session, courseCode)
    await disableConflictFilter(session)
  } catch (error) {
    throw new AutomationError(
      'structure',
      `Không mở được danh sách lớp của môn ${courseCode}.`,
      error
    )
  }
}

function sectionsFingerprint(sections: Section[]): string {
  return sections
    .map(
      (section) =>
        `${section.id}:` +
        section.components
          .map(
            (component) =>
              `${component.name}[` +
              component.blocks
                .map(
                  (block) =>
                    `${block.day}/${block.periods.join(',')}/${block.room ?? ''}/${block.startDate ?? ''}/${block.endDate ?? ''}`
                )
                .join('+') +
              ']'
          )
          .join('|')
    )
    .join('||')
}

/**
 * Blazor có thể render từng dòng (nhất là dòng buổi 2 của môn thể thao) sau modal.
 * Đọc lặp tới khi cấu trúc ổn định để không bỏ sót buổi học.
 */
async function readStableModalSections(
  session: SectionsReadSession,
  courseCode: string
): Promise<Section[]> {
  const startedAt = Date.now()
  let lastFingerprint = ''
  let stableCount = 0
  let best: Section[] = []

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const modalHtml = await session.eval<string>(MODAL_HTML_SCRIPT)
    if (!modalHtml) {
      throw new AutomationError('structure', 'Không đọc được nội dung danh sách lớp.')
    }
    const sections = parseSections(modalHtml, courseCode)
    if (sections.length > 0) best = sections
    const fingerprint = sectionsFingerprint(sections)
    if (fingerprint === lastFingerprint) {
      stableCount += 1
    } else {
      stableCount = 0
      lastFingerprint = fingerprint
    }
    if (Date.now() - startedAt > 700 && stableCount >= 2) return sections
    await sleep(180)
  }
  return best
}

/** Mở modal (chỉ xem), parse các dòng lớp trong modal rồi trả Section đã gộp bundle. */
export async function loadSections(
  session: SectionsReadSession,
  courseCode: string
): Promise<Section[]> {
  await openCourseModal(session, courseCode)
  return readStableModalSections(session, courseCode)
}

export const CLOSE_MODAL_SCRIPT = `(function(){const b=document.querySelector('.blazored-modal-close, .modal.show .close, [data-dismiss="modal"]');if(b){b.click();return true}return false})()`

export const MODAL_PRESENT_SCRIPT =
  '(function(){return !!document.querySelector(' + JSON.stringify(MODAL_ROOT_SELECTOR) + ')})()'

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Chờ modal cũ biến mất hẳn để không đọc nhầm nội dung môn trước. */
async function waitForModalClosed(
  session: Pick<BrowserSession, 'eval'>,
  timeoutMs = 1200
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const present = await session.eval<boolean>(MODAL_PRESENT_SCRIPT).catch(() => false)
    if (!present) return
    await sleep(120)
  }
}

/** Đóng modal danh sách lớp (chỉ đóng cửa sổ xem, không thao tác ghi) và chờ đóng hẳn. */
export async function closeCourseModal(session: Pick<BrowserSession, 'eval'>): Promise<void> {
  try {
    await session.eval<boolean>(CLOSE_MODAL_SCRIPT)
  } catch {
    // Không đóng được cũng không sao; vòng chờ bên dưới sẽ xử lý.
  }
  await waitForModalClosed(session)
}

function modalCourseScript(courseCode: string): string {
  return (
    '(function(){const m=document.querySelector(' +
    JSON.stringify(MODAL_ROOT_SELECTOR) +
    ');if(!m)return false;return ((m.innerText||m.textContent||"").indexOf(' +
    JSON.stringify(courseCode) +
    ')>=0)})()'
  )
}

/** Chờ modal hiện tại đúng là của môn cần xem (tránh đọc modal cũ). */
async function waitForModalCourse(
  session: SectionsReadSession,
  courseCode: string,
  timeoutMs = 6000
): Promise<void> {
  const script = modalCourseScript(courseCode)
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const matches = await session.eval<boolean>(script).catch(() => false)
    if (matches) return
    await sleep(150)
  }
  throw new AutomationError(
    'structure',
    `Modal danh sách lớp không khớp môn ${courseCode}. Không đọc dữ liệu để tránh nhầm lịch.`
  )
}
