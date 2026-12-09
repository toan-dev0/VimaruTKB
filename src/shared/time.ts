import type { Block } from './types'

/** Quy ước tiết (QĐ-06): sáng = 1–5, chiều = 6–10. */
export const MORNING_END_PERIOD = 5
export const DAYS = [2, 3, 4, 5, 6, 7] as const
export const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

const SCHEDULE_PATTERN =
  /Thứ\s*(\d)\s*[-–—:]\s*Tiết\s*([0-9,\s\-–]+?)\s*[-–—]\s*Phòng\s*([^|<]+?)(?=\s*Thứ\s*\d|\s*\||\s*$)/gi

const DATE_RANGE_PATTERN =
  /Từ\s+ngày\s+(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*(?:đến|tới)\s*ngày\s*(\d{1,2})\/(\d{1,2})\/(\d{4}))?/gi

function isoDate(day: string, month: string, year: string): string | null {
  const dayNumber = Number(day)
  const monthNumber = Number(month)
  if (monthNumber < 1 || monthNumber > 12 || dayNumber < 1 || dayNumber > 31) return null
  return `${year}-${String(monthNumber).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`
}

export function parsePeriodList(raw: string): number[] {
  const periods = new Set<number>()
  const tokens = raw.split(/[,\s]+/).filter(Boolean)
  for (const token of tokens) {
    const range = token.match(/^(\d+)\s*[-–]\s*(\d+)$/)
    if (range) {
      const start = Number(range[1])
      const end = Number(range[2])
      for (let p = Math.min(start, end); p <= Math.max(start, end); p += 1) periods.add(p)
      continue
    }
    if (/^\d+$/.test(token)) periods.add(Number(token))
  }
  return [...periods].filter((p) => p >= 1 && p <= 10).sort((a, b) => a - b)
}

/** Parse mọi dòng lịch trong một chuỗi (hỗ trợ 2 buổi/tuần). */
export function parseLichAll(text: string): Block[] {
  // Tách các dòng lịch trước khi regex: HTML dùng <br>/</div>, dữ liệu đã strip dùng ' | '.
  const normalized = text
    .replace(/<br\s*\/?>/gi, ' | ')
    .replace(/<\/(?:div|p|li|tr|td|span)>/gi, ' | ')
  const dateRanges = [...normalized.matchAll(DATE_RANGE_PATTERN)]
    .map((match) => {
      const startDate = isoDate(match[1] ?? '', match[2] ?? '', match[3] ?? '')
      const endDate = match[4] ? isoDate(match[4], match[5] ?? '', match[6] ?? '') : null
      return { index: match.index ?? 0, startDate, endDate }
    })
    .filter((range): range is { index: number; startDate: string; endDate: string | null } =>
      Boolean(range.startDate)
    )
  const blocks: Block[] = []
  for (const match of normalized.matchAll(SCHEDULE_PATTERN)) {
    const day = Number(match[1])
    const periods = parsePeriodList(match[2] ?? '')
    const room = (match[3] ?? '').trim()
    if (!Number.isFinite(day) || periods.length === 0) continue
    const block: Block = { day, periods, room: room || undefined }
    const range = dateRanges.filter((item) => item.index <= (match.index ?? 0)).at(-1)
    if (range) {
      block.startDate = range.startDate
      if (range.endDate) block.endDate = range.endDate
    }
    blocks.push(block)
  }
  return blocks
}

/** parseLich('Thứ 5 - Tiết 6, 7, 8 - Phòng 310-A4') -> Block; chuỗi lạ trả null. */
export function parseLich(text: string): Block | null {
  return parseLichAll(text)[0] ?? null
}

export function isSang(period: number): boolean {
  return Number.isInteger(period) && period >= 1 && period <= MORNING_END_PERIOD
}

export function isChieu(period: number): boolean {
  return Number.isInteger(period) && period > MORNING_END_PERIOD && period <= 10
}

export function periodsOverlap(a: number[], b: number[]): boolean {
  return a.some((period) => b.includes(period))
}

export function overlaps(a: Block, b: Block): boolean {
  return a.day === b.day && periodsOverlap(a.periods, b.periods)
}

export function overlapsAny(block: Block, blocks: Block[]): boolean {
  return blocks.some((other) => overlaps(block, other))
}

export function blockKey(block: Block): string {
  return `${block.day}|${block.periods.join(',')}|${block.room ?? ''}`
}
