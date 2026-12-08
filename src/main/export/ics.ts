import type { Block } from '@shared/types'

export interface IcsAssignment {
  courseCode: string
  sectionId: string
  cohort?: string
  teacher?: string
  blocks: Block[]
}

export interface PeriodTime {
  start: string
  end: string
}

/** Bảng giờ tiết mặc định (có thể chỉnh ở phiên bản sau). */
export const DEFAULT_PERIOD_TIMES: Record<number, PeriodTime> = {
  1: { start: '07:00', end: '07:45' },
  2: { start: '07:50', end: '08:35' },
  3: { start: '08:40', end: '09:25' },
  4: { start: '09:30', end: '10:15' },
  5: { start: '10:20', end: '11:05' },
  6: { start: '13:00', end: '13:45' },
  7: { start: '13:50', end: '14:35' },
  8: { start: '14:40', end: '15:25' },
  9: { start: '15:30', end: '16:15' },
  10: { start: '16:20', end: '17:05' }
}

export interface IcsOptions {
  startDate?: string
  weeks?: number
  periodTimes?: Record<number, PeriodTime>
}

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function parseDate(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function nextMonday(): Date {
  const now = new Date()
  const day = now.getDay()
  const delta = day === 1 ? 7 : (8 - day) % 7
  const monday = new Date(now)
  monday.setDate(now.getDate() + delta)
  monday.setHours(0, 0, 0, 0)
  return monday
}

function compactDate(base: Date, offsetDays: number): string {
  const date = new Date(base)
  date.setDate(base.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}${month}${day}`
}

function compactTime(time: string): string {
  return time.replace(':', '') + '00'
}

/**
 * Sinh file .ics (RFC 5545) cho thời khóa biểu tuần, lặp hằng tuần.
 * Không có backend; chỉ dùng block (thứ, tiết) và bảng giờ mặc định.
 */
export function buildIcs(assignments: IcsAssignment[], options: IcsOptions = {}): string {
  const periodTimes = options.periodTimes ?? DEFAULT_PERIOD_TIMES
  const weeks = Math.max(1, Math.min(options.weeks ?? 16, 52))
  const start = parseDate(options.startDate) ?? nextMonday()
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VIMARU TKB//Timetable//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ]

  for (const assignment of assignments) {
    const label = `${assignment.courseCode} ${assignment.sectionId}${
      assignment.cohort ? `.${assignment.cohort}` : ''
    }`
    for (const block of assignment.blocks) {
      const periods = [...block.periods].sort((a, b) => a - b)
      const firstPeriod = periods[0]
      const lastPeriod = periods[periods.length - 1]
      if (firstPeriod === undefined || lastPeriod === undefined) continue
      const startTime = periodTimes[firstPeriod]
      const endTime = periodTimes[lastPeriod]
      if (!startTime || !endTime) continue
      const dayOffset = block.day - 2
      const uid = `${assignment.courseCode}-${assignment.sectionId}${
        assignment.cohort ? `-${assignment.cohort}` : ''
      }-${block.day}-${periods.join('')}@vimaru-tkb`
      lines.push(
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${compactDate(start, 0)}T000000Z`,
        `DTSTART:${compactDate(start, dayOffset)}T${compactTime(startTime.start)}`,
        `DTEND:${compactDate(start, dayOffset)}T${compactTime(endTime.end)}`,
        `RRULE:FREQ=WEEKLY;COUNT=${weeks}`,
        `SUMMARY:${escapeIcs(label)}`,
        `LOCATION:${escapeIcs(block.room ?? '')}`,
        `DESCRIPTION:${escapeIcs(assignment.teacher ?? '')}`,
        'END:VEVENT'
      )
    }
  }

  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}
