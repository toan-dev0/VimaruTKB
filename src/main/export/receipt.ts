import type { Block } from '@shared/types'

export interface ReceiptAssignment {
  courseCode: string
  sectionId: string
  cohort?: string
  blocks: Block[]
  teacher?: string
}

export type ReceiptFormat = 'csv' | 'text'

const HEADERS = ['Mã môn học', 'Tên môn học', 'Mã lớp', 'Thứ', 'Tiết', 'Phòng', 'Giảng viên']

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function sectionLabel(assignment: ReceiptAssignment): string {
  return assignment.cohort ? `${assignment.sectionId}.${assignment.cohort}` : assignment.sectionId
}

export function buildReceiptRows(
  assignments: ReceiptAssignment[],
  courseNames: Record<string, string> = {}
): string[][] {
  const rows: string[][] = [HEADERS]
  for (const assignment of assignments) {
    const blocks = assignment.blocks.length > 0 ? assignment.blocks : [null]
    for (const block of blocks) {
      rows.push([
        assignment.courseCode,
        courseNames[assignment.courseCode] ?? '',
        sectionLabel(assignment),
        block ? `Thứ ${block.day}` : '',
        block ? block.periods.join(', ') : '',
        block?.room ?? '',
        assignment.teacher ?? ''
      ])
    }
  }
  return rows
}

/** Sinh nội dung phiếu gợi ý đăng ký (CSV hoặc text tab-separated). */
export function buildReceipt(
  assignments: ReceiptAssignment[],
  format: ReceiptFormat,
  courseNames: Record<string, string> = {}
): string {
  const rows = buildReceiptRows(assignments, courseNames)
  if (format === 'csv') {
    return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`
  }
  return `${rows.map((row) => row.join('\t')).join('\n')}\n`
}

export function sanitizeReceiptBlocks(value: unknown): Block[] {
  if (!Array.isArray(value)) return []
  const result: Block[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const block = item as Partial<Block>
    if (!Number.isInteger(block.day) || (block.day as number) < 2 || (block.day as number) > 7) {
      continue
    }
    if (!Array.isArray(block.periods)) continue
    const periods = [
      ...new Set(
        block.periods.filter(
          (period): period is number => Number.isInteger(period) && period >= 1 && period <= 10
        )
      )
    ].sort((a, b) => a - b)
    if (periods.length === 0) continue
    const room =
      typeof block.room === 'string' ? block.room.replace(/[<>]/g, '').slice(0, 60) : undefined
    result.push({ day: block.day as number, periods, room })
  }
  return result
}
