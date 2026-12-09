import type { Block, CourseStatus, Section, TeacherPreferences } from '@shared/types'
import { overlaps, overlapsAny } from '@shared/time'

export interface SectionVariant {
  courseCode: string
  sectionId: string
  section: Section
  cohort?: string
  blocks: Block[]
  full: boolean
  teacher?: string
}

export interface SolveInput {
  /** Mã các môn người dùng chọn. */
  courses: string[]
  sections: Record<string, Section[]>
  /** Các ô người dùng đánh dấu bận/nghỉ. */
  blocked?: Block[]
  /** Nhóm loại trừ lẫn nhau (vd thể thao): chọn đúng 1 môn trong nhóm. */
  exclusiveGroups?: string[][]
  /** Trạng thái môn; môn không 'open' bị loại khỏi lịch. */
  status?: Record<string, CourseStatus>
  /** Chữ ký nghiệm đã xem (UC-08) để loại trừ. */
  exclude?: string[]
  /** Khung giờ đã xem: chỉ trả các bố cục thời gian khác. */
  excludeLayoutKeys?: string[]
  /** Gộp các nghiệm cùng bố cục thời gian, chỉ giữ nghiệm tốt nhất. */
  distinctLayouts?: boolean
  /** Ghim lớp cho môn, dạng `sectionId` hoặc `sectionId.COHORT`. */
  fixed?: Record<string, string>
  /** Giảng viên mong muốn / không mong muốn theo môn. */
  teacherPreferences?: TeacherPreferences
  /** Mã các môn thể chất (được phép đi cùng tòa A/C trong cùng buổi). */
  sportCourses?: string[]
  /** Bật/tắt ràng buộc cùng tòa trong mỗi buổi sáng/chiều. */
  buildingRule?: boolean
  maxSolutions?: number
  timeLimitMs?: number
}

export interface PlacedSection {
  courseCode: string
  sectionId: string
  cohort?: string
  section: Section
  blocks: Block[]
}

export interface SectionChoice {
  courseCode: string
  sectionId: string
  cohort?: string
  section: Section
  blocks: Block[]
  teacher?: string
}

export interface Solution {
  assignments: PlacedSection[]
  score: number
  signature: string
  layoutKey?: string
}

export interface SolveResult {
  solutions: Solution[]
  exhausted: boolean
  reason?: string
  suggestions?: string[]
}

export const DEFAULT_MAX_SOLUTIONS = 60
export const DEFAULT_TIME_LIMIT_MS = 900

/** Sinh các biến thể của một lớp: Lý thuyết + đúng một cohort TH (nếu có). */
/** Mã tòa cụ thể: A1, A6, B1, B2, C1, C2... */
export type BuildingId = string

/** Tòa nhà từ tên phòng thật: 312-A4 → A4, 204A4 → A4, 310-B5 → B5, 304C2 → C2. */
export function buildingOfRoom(room?: string): BuildingId | null {
  const value = room?.trim()
  if (!value) return null
  const hyphenated = value.match(/-([A-Z]\d+)$/i)
  if (hyphenated?.[1]) return hyphenated[1].toUpperCase()
  const attached = value.match(/[0-9]([A-Z]\d+)$/i)
  if (attached?.[1]) return attached[1].toUpperCase()
  const standalone = value.match(/^([A-Z]\d+)$/i)
  if (standalone?.[1]) return standalone[1].toUpperCase()
  return null
}

interface HalfBlock {
  start: number
  end: number
  building: BuildingId | null
  sport: boolean
}

function blocksAdjacent(first: HalfBlock, second: HalfBlock): boolean {
  return Math.max(first.start, second.start) <= Math.min(first.end, second.end) + 1
}

function buildHalfBlocks(
  assignments: PlacedSection[],
  sportCourses: Set<string>
): Map<string, HalfBlock[]> {
  const halves = new Map<string, HalfBlock[]>()
  for (const assignment of assignments) {
    const sport = sportCourses.has(assignment.courseCode)
    for (const block of assignment.blocks) {
      const morning = block.periods.filter((period) => period <= 5)
      const afternoon = block.periods.filter((period) => period > 5)
      const parts: Array<[string, number[]]> = []
      if (morning.length > 0) parts.push(['morning', morning])
      if (afternoon.length > 0) parts.push(['afternoon', afternoon])
      for (const [part, periods] of parts) {
        const key = `${block.day}:${part}`
        const list = halves.get(key) ?? []
        list.push({
          start: Math.min(...periods),
          end: Math.max(...periods),
          building: buildingOfRoom(block.room),
          sport
        })
        halves.set(key, list)
      }
    }
  }
  return halves
}

/**
 * Quy tắc tòa:
 * - Hai lớp liền kề phải cùng tòa; đổi tòa cần ít nhất một tiết nghỉ.
 * - Thể chất tối đa một buổi; không liền kề tòa B (có tiết nghỉ thì được).
 * - Thể chất liền kề tòa A/C vẫn hợp lệ nhưng bị trừ điểm để ưu tiên tiết nghỉ.
 */
function violatesBuildingRule(assignments: PlacedSection[], sportCourses: Set<string>): boolean {
  for (const blocks of buildHalfBlocks(assignments, sportCourses).values()) {
    const academic = blocks
      .filter((block) => !block.sport && block.building)
      .sort((a, b) => a.start - b.start)
    for (let index = 1; index < academic.length; index += 1) {
      const previous = academic[index - 1]!
      const current = academic[index]!
      if (previous.building !== current.building && current.start <= previous.end + 1) {
        return true
      }
    }

    const sports = blocks.filter((block) => block.sport)
    if (sports.length > 1) return true
    if (sports.length === 1) {
      const sport = sports[0]!
      if (
        academic.some((block) => block.building?.startsWith('B') && blocksAdjacent(sport, block))
      ) {
        return true
      }
    }
  }
  return false
}

function sportGapPenalty(assignments: PlacedSection[], sportCourses: string[]): number {
  if (sportCourses.length === 0) return 0
  const sportSet = new Set(sportCourses)
  let penalty = 0
  for (const blocks of buildHalfBlocks(assignments, sportSet).values()) {
    const academic = blocks.filter((block) => !block.sport && block.building)
    const sports = blocks.filter((block) => block.sport)
    if (sports.length !== 1) continue
    const sport = sports[0]!
    if (
      academic.some((block) => !block.building?.startsWith('B') && blocksAdjacent(sport, block))
    ) {
      penalty += 25
    }
  }
  return penalty
}

/** Các lớp khác cùng khung giờ, đã kiểm tra ràng buộc tòa/ô bận/giảng viên. */
export function sectionAlternatives(
  input: SolveInput,
  chosen: PlacedSection[]
): Record<string, SectionChoice[]> {
  const blocked = input.blocked ?? []
  const sportSet = new Set(input.sportCourses ?? [])
  const result: Record<string, SectionChoice[]> = {}

  for (const assignment of chosen) {
    const code = assignment.courseCode
    const targetLayout = layoutKeyOf([assignment])
    const avoid = new Set(input.teacherPreferences?.[code]?.avoid ?? [])
    const preferred = new Set(input.teacherPreferences?.[code]?.prefer ?? [])
    const seen = new Set<string>()
    const options: SectionChoice[] = []

    for (const section of input.sections[code] ?? []) {
      for (const variant of sectionVariants(section)) {
        if (variant.full) continue
        if (variant.blocks.length > 0 && hasSelfOverlap(variant.blocks)) continue
        if (variant.blocks.some((block) => overlapsAny(block, blocked))) continue
        const teachers = variantTeachers(variant)
        if (teachers.some((teacher) => avoid.has(teacher))) continue
        const trial: PlacedSection = {
          ...assignment,
          sectionId: variant.sectionId,
          cohort: variant.cohort,
          section: variant.section,
          blocks: variant.blocks
        }
        if (layoutKeyOf([trial]) !== targetLayout) continue
        const trialAssignments = chosen.map((item) => (item.courseCode === code ? trial : item))
        if (violatesBuildingRule(trialAssignments, sportSet)) continue
        const key = `${variant.sectionId}#${variant.cohort ?? ''}`
        if (seen.has(key)) continue
        seen.add(key)
        options.push({
          courseCode: code,
          sectionId: variant.sectionId,
          cohort: variant.cohort,
          section: variant.section,
          blocks: variant.blocks,
          teacher: teachers.join(', ') || undefined
        })
      }
    }

    options.sort((a, b) => {
      const aPreferred = a.teacher
        ? teachersText(a.teacher).some((teacher) => preferred.has(teacher))
        : false
      const bPreferred = b.teacher
        ? teachersText(b.teacher).some((teacher) => preferred.has(teacher))
        : false
      if (aPreferred !== bPreferred) return aPreferred ? -1 : 1
      return `${a.sectionId}${a.cohort ?? ''}`.localeCompare(`${b.sectionId}${b.cohort ?? ''}`)
    })
    result[code] = options
  }

  return result
}

function teachersText(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

/** Bố cục thời gian: chỉ các ô thứ/tiết, bỏ qua mã lớp/giảng viên/phòng. */
export function layoutKeyOf(assignments: PlacedSection[]): string {
  const cells = new Set<string>()
  for (const assignment of assignments) {
    for (const block of assignment.blocks) {
      for (const period of block.periods) cells.add(`${block.day}-${period}`)
    }
  }
  return [...cells].sort().join('|')
}

export function solutionLayoutKey(solution: Solution): string {
  return solution.layoutKey ?? layoutKeyOf(solution.assignments)
}

export function variantKey(variant: Pick<SectionVariant, 'sectionId' | 'cohort'>): string {
  return `${variant.sectionId}${variant.cohort ? `.${variant.cohort}` : ''}`
}

/** Tên các giảng viên thực sự tham gia biến thể lớp (LT + cohort được chọn). */
export function variantTeachers(variant: SectionVariant): string[] {
  const chosen = variant.section.components.filter(
    (component) => !component.cohort || component.cohort === variant.cohort
  )
  const names = chosen
    .map((component) => component.teacher?.trim())
    .filter((name): name is string => Boolean(name))
  if (names.length === 0 && variant.section.teacher?.trim())
    names.push(variant.section.teacher.trim())
  return [...new Set(names)]
}

export function sectionVariants(section: Section): SectionVariant[] {
  const ltBlocks = section.components
    .filter((component) => !component.cohort)
    .flatMap((component) => component.blocks)
  const cohorts = [
    ...new Set(section.components.filter((c) => c.cohort).map((c) => c.cohort as string))
  ]

  if (cohorts.length === 0) {
    return [
      {
        courseCode: section.courseCode,
        sectionId: section.id,
        section,
        blocks: dedupeBlocks(ltBlocks.length > 0 ? ltBlocks : section.blocks),
        full: section.full,
        teacher: section.teacher
      }
    ]
  }

  return cohorts.map((cohort) => {
    const cohortComponent = section.components.find((component) => component.cohort === cohort)
    const blocks = dedupeBlocks([...ltBlocks, ...(cohortComponent?.blocks ?? [])])
    return {
      courseCode: section.courseCode,
      sectionId: section.id,
      section,
      cohort,
      blocks,
      full: section.full || (cohortComponent?.full ?? false),
      teacher: section.teacher ?? cohortComponent?.teacher
    }
  })
}

function dedupeBlocks(blocks: Block[]): Block[] {
  const seen = new Map<string, Block>()
  for (const block of blocks) {
    const key = `${block.day}|${block.periods.join(',')}|${block.room ?? ''}`
    if (!seen.has(key)) seen.set(key, block)
  }
  return [...seen.values()]
}

function hasSelfOverlap(blocks: Block[]): boolean {
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      if (overlaps(blocks[i] as Block, blocks[j] as Block)) return true
    }
  }
  return false
}

function computeScore(
  assignments: PlacedSection[],
  teacherPreferences?: TeacherPreferences,
  sportCourses: string[] = []
): number {
  const byDay = new Map<number, number[]>()
  let lateCount = 0
  for (const assignment of assignments) {
    for (const block of assignment.blocks) {
      const list = byDay.get(block.day) ?? []
      list.push(...block.periods)
      byDay.set(block.day, list)
      lateCount += block.periods.filter((p) => p >= 9).length
    }
  }
  let gaps = 0
  for (const periods of byDay.values()) {
    const sorted = [...new Set(periods)].sort((a, b) => a - b)
    if (sorted.length === 0) continue
    const first = sorted[0] as number
    const last = sorted[sorted.length - 1] as number
    gaps += last - first + 1 - sorted.length
  }
  let teacherBonus = 0
  for (const assignment of assignments) {
    const preferred = teacherPreferences?.[assignment.courseCode]?.prefer ?? []
    if (preferred.length === 0) continue
    const teachers = variantTeachers({
      courseCode: assignment.courseCode,
      sectionId: assignment.sectionId,
      cohort: assignment.cohort,
      section: assignment.section,
      blocks: assignment.blocks,
      full: false
    })
    if (teachers.some((teacher) => preferred.includes(teacher))) teacherBonus -= 120
  }
  return (
    byDay.size * 100 +
    gaps * 10 +
    lateCount * 5 +
    teacherBonus +
    sportGapPenalty(assignments, sportCourses)
  )
}

function signatureOf(assignments: PlacedSection[]): string {
  return assignments
    .map((a) => `${a.courseCode}:${a.sectionId}${a.cohort ? `.${a.cohort}` : ''}`)
    .sort()
    .join('|')
}

interface Candidate {
  courseCode: string
  section: Section
  variant: SectionVariant
}

interface Variable {
  label: string
  candidates: Candidate[]
}

export function solve(input: SolveInput): SolveResult {
  const blocked = input.blocked ?? []
  const exclude = new Set(input.exclude ?? [])
  const excludeLayouts = new Set(input.excludeLayoutKeys ?? [])
  const sportCourses = new Set(input.sportCourses ?? [])
  const enforceBuildingRule = input.buildingRule !== false
  const maxSolutions = input.maxSolutions ?? DEFAULT_MAX_SOLUTIONS
  const timeLimitMs = input.timeLimitMs ?? DEFAULT_TIME_LIMIT_MS
  const startedAt = Date.now()
  const suggestions: string[] = []

  const eligible = (code: string): boolean => {
    const status = input.status?.[code]
    return status === undefined || status === 'open'
  }

  function variantsFor(code: string): Candidate[] {
    const sections = input.sections[code] ?? []
    const candidates: Candidate[] = []
    const fixedKey = input.fixed?.[code]
    const avoid = new Set(input.teacherPreferences?.[code]?.avoid ?? [])
    for (const section of sections) {
      for (const variant of sectionVariants(section)) {
        if (fixedKey && variantKey(variant) !== fixedKey) continue
        if (variant.full) continue
        if (variant.blocks.length > 0 && hasSelfOverlap(variant.blocks)) continue
        if (
          variant.blocks.length > 0 &&
          variant.blocks.some((block) => overlapsAny(block, blocked))
        ) {
          continue
        }
        if (avoid.size > 0) {
          const teachers = variantTeachers(variant)
          if (teachers.some((teacher) => avoid.has(teacher))) continue
        }
        candidates.push({ courseCode: code, section, variant })
      }
    }
    return candidates
  }

  const groupMembers = new Set((input.exclusiveGroups ?? []).flat())
  const variables: Variable[] = []

  for (const course of input.courses) {
    if (groupMembers.has(course)) continue
    if (!eligible(course)) continue
    const candidates = variantsFor(course)
    if (candidates.length === 0) {
      const avoiding = (input.teacherPreferences?.[course]?.avoid.length ?? 0) > 0
      return {
        solutions: [],
        exhausted: true,
        reason: `Môn ${course} không có lớp phù hợp (đã đầy, trùng thời gian bận${
          avoiding ? ', bị loại do giảng viên không mong muốn' : ''
        } hoặc chưa có dữ liệu lớp).`,
        suggestions: [
          'Bỏ bớt thời gian bận',
          'Làm mới dữ liệu lớp',
          ...(avoiding ? ['Bỏ giảng viên không mong muốn'] : []),
          'Chọn lớp cùng tòa hoặc có tiết nghỉ giữa các tòa',
          'Bỏ chọn môn này'
        ]
      }
    }
    variables.push({ label: course, candidates })
  }

  for (const group of input.exclusiveGroups ?? []) {
    const selected = group.filter((code) => input.courses.includes(code) && eligible(code))
    if (selected.length === 0) continue
    const candidates = selected.flatMap((code) => variantsFor(code))
    if (candidates.length === 0) {
      return {
        solutions: [],
        exhausted: true,
        reason: 'Nhóm môn lựa chọn (ví dụ thể thao) không có lớp phù hợp.',
        suggestions: ['Bỏ bớt thời gian bận', 'Chọn môn khác trong nhóm']
      }
    }
    variables.push({ label: selected.join('|'), candidates })
  }

  if (variables.length === 0) {
    return {
      solutions: [],
      exhausted: true,
      reason: 'Chưa có môn học nào cần xếp lịch.',
      suggestions: ['Chọn môn trước khi xếp lịch']
    }
  }

  variables.sort((a, b) => a.candidates.length - b.candidates.length)

  const found: Solution[] = []
  const foundByLayout = new Map<string, Solution>()
  const used: Block[] = []
  const picked: Array<Candidate | null> = new Array(variables.length).fill(null)
  let timedOut = false

  function solutionCount(): number {
    return input.distinctLayouts ? foundByLayout.size : found.length
  }

  function reachedLimit(): boolean {
    if (solutionCount() >= maxSolutions) return true
    if (Date.now() - startedAt > timeLimitMs) {
      timedOut = true
      return true
    }
    return false
  }

  function backtrack(index: number): void {
    if (reachedLimit()) return
    if (index === variables.length) {
      const assignments: PlacedSection[] = picked
        .filter((candidate): candidate is Candidate => candidate !== null)
        .map((candidate) => ({
          courseCode: candidate.courseCode,
          sectionId: candidate.section.id,
          cohort: candidate.variant.cohort,
          section: candidate.section,
          blocks: candidate.variant.blocks
        }))
      if (enforceBuildingRule && violatesBuildingRule(assignments, sportCourses)) return
      const signature = signatureOf(assignments)
      const layoutKey = layoutKeyOf(assignments)
      if (exclude.has(signature) || excludeLayouts.has(layoutKey)) return
      const solution: Solution = {
        assignments,
        score: computeScore(assignments, input.teacherPreferences, input.sportCourses),
        signature,
        layoutKey
      }
      if (input.distinctLayouts) {
        const current = foundByLayout.get(layoutKey)
        if (!current || solution.score < current.score) foundByLayout.set(layoutKey, solution)
      } else {
        found.push(solution)
      }
      return
    }

    const variable = variables[index] as Variable
    for (const candidate of variable.candidates) {
      if (candidate.variant.blocks.some((block) => overlapsAny(block, used))) continue
      picked[index] = candidate
      const added = candidate.variant.blocks
      used.push(...added)
      backtrack(index + 1)
      used.length -= added.length
      picked[index] = null
      if (reachedLimit()) return
    }
  }

  backtrack(0)

  const solutions = input.distinctLayouts ? [...foundByLayout.values()] : found
  solutions.sort((a, b) => a.score - b.score || a.signature.localeCompare(b.signature))

  if (solutions.length === 0) {
    if (timedOut) {
      return { solutions: [], exhausted: true, reason: 'Đã hết thời gian tìm lịch.', suggestions }
    }
    if (exclude.size > 0 || excludeLayouts.size > 0) {
      return {
        solutions: [],
        exhausted: true,
        reason: 'Đã hết phương án thời khóa biểu khác.',
        suggestions: ['Nới thời gian bận hoặc bỏ bớt môn để có thêm phương án']
      }
    }
    return {
      solutions: [],
      exhausted: true,
      reason:
        'Không tìm được thời khóa biểu hợp lệ (trùng lịch, trùng thời gian bận hoặc khác tòa trong cùng buổi).',
      suggestions: [
        'Bỏ bớt thời gian bận',
        'Chọn lớp cùng tòa hoặc có tiết nghỉ giữa các tòa',
        'Bỏ chọn một môn',
        'Chọn môn khác'
      ]
    }
  }

  return { solutions, exhausted: solutions.length < maxSolutions }
}
