import { overlapsAny } from '@shared/time'
import type { Block, CourseStatus, Section, TeacherPreferences } from '@shared/types'
import { sectionVariants, solve, variantKey, type Solution } from '@services/solver'

export interface JointUserInput {
  id: string
  name: string
  courses: string[]
  sections: Record<string, Section[]>
  blocked: Block[]
  status?: Record<string, CourseStatus>
  teacherPreferences?: TeacherPreferences
  sportCourses?: string[]
}

export interface JointOptions {
  maxCandidatesPerUser?: number
  restarts?: number
  sweeps?: number
  seed?: number
  solverMaxSolutions?: number
  solverTimeMs?: number
  generationBudgetMs?: number
  totalBudgetMs?: number
}

export interface JointUserPlan {
  id: string
  name: string
  solution: Solution
}

export interface JointSharedCourse {
  courseCode: string
  sectionId: string
  cohort?: string
  userIds: string[]
  userNames: string[]
  all: boolean
  blocks: Block[]
  courseName?: string
}

export interface JointPlan {
  users: JointUserPlan[]
  shared: JointSharedCourse[]
  score: number
  fullSharedCourses: number
  coAttendance: number
}

export interface JointResult {
  ok: boolean
  plan?: JointPlan
  reason?: string
  suggestions?: string[]
}

const DEFAULTS = {
  maxCandidatesPerUser: 100,
  restarts: 12,
  sweeps: 6,
  seed: 20261209,
  solverMaxSolutions: 36,
  solverTimeMs: 260,
  generationBudgetMs: 9000,
  totalBudgetMs: 15000
}

interface Evaluation {
  score: number
  fullSharedCourses: number
  coAttendance: number
  shared: JointSharedCourse[]
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function supportedKeys(user: JointUserInput): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>()
  for (const course of user.courses) {
    const keys = new Set<string>()
    for (const section of user.sections[course] ?? []) {
      for (const variant of sectionVariants(section)) {
        if (variant.full) continue
        if (
          variant.blocks.length > 0 &&
          variant.blocks.some((block) => overlapsAny(block, user.blocked))
        ) {
          continue
        }
        keys.add(variantKey(variant))
      }
    }
    result.set(course, keys)
  }
  return result
}

/**
 * Sinh danh sách nghiệm ứng viên cho một người:
 * - các nghiệm tốt nhất theo điểm cá nhân;
 * - thêm nghiệm ghim từng lớp có khả năng học chung với người khác.
 */
function generateCandidates(
  user: JointUserInput,
  commonKeys: Map<string, Set<string>>,
  options: Required<JointOptions>,
  deadline: number
): { solutions: Solution[]; reason?: string; suggestions?: string[] } {
  const baseInput = {
    courses: user.courses,
    sections: user.sections,
    blocked: user.blocked,
    status: user.status,
    teacherPreferences: user.teacherPreferences,
    sportCourses: user.sportCourses,
    maxSolutions: options.solverMaxSolutions,
    timeLimitMs: options.solverTimeMs
  }
  const base = solve(baseInput)
  if (base.solutions.length === 0) {
    return { solutions: [], reason: base.reason, suggestions: base.suggestions }
  }

  const seen = new Set(base.solutions.map((solution) => solution.signature))
  const candidates = [...base.solutions]

  for (const course of user.courses) {
    const keys = commonKeys.get(course)
    if (!keys || keys.size === 0) continue
    for (const key of keys) {
      if (Date.now() > deadline || candidates.length >= options.maxCandidatesPerUser * 2) break
      const forced = solve({
        ...baseInput,
        fixed: { [course]: key },
        maxSolutions: 4,
        timeLimitMs: Math.min(220, options.solverTimeMs)
      })
      for (const solution of forced.solutions) {
        if (seen.has(solution.signature)) continue
        seen.add(solution.signature)
        candidates.push(solution)
      }
    }
  }

  candidates.sort((a, b) => a.score - b.score || a.signature.localeCompare(b.signature))
  return { solutions: candidates.slice(0, options.maxCandidatesPerUser) }
}

/** Tính lại môn học chung khi người dùng đổi lớp thủ công sau khi xếp lịch. */
export function summarizePlan(
  users: ReadonlyArray<{ id: string; name: string }>,
  solutions: Solution[]
): Evaluation {
  const byCourse = new Map<
    string,
    Map<string, { userIds: string[]; userNames: string[]; blocks: Block[] }>
  >()
  const selectingCount = new Map<string, number>()

  solutions.forEach((solution, index) => {
    const user = users[index]
    if (!user) return
    for (const assignment of solution.assignments) {
      selectingCount.set(
        assignment.courseCode,
        (selectingCount.get(assignment.courseCode) ?? 0) + 1
      )
      const key = variantKey({ sectionId: assignment.sectionId, cohort: assignment.cohort })
      const variants = byCourse.get(assignment.courseCode) ?? new Map()
      const entry = variants.get(key) ?? { userIds: [], userNames: [], blocks: assignment.blocks }
      if (!entry.userIds.includes(user.id)) {
        entry.userIds.push(user.id)
        entry.userNames.push(user.name)
      }
      variants.set(key, entry)
      byCourse.set(assignment.courseCode, variants)
    }
  })

  const shared: JointSharedCourse[] = []
  let fullSharedCourses = 0
  let coAttendance = 0

  for (const [courseCode, variants] of byCourse) {
    let bestKey: string | null = null
    let bestCount = 0
    for (const [key, entry] of variants) {
      if (entry.userIds.length > bestCount) {
        bestCount = entry.userIds.length
        bestKey = key
      }
    }
    if (!bestKey || bestCount < 2) continue
    const entry = variants.get(bestKey) ?? { userIds: [], userNames: [], blocks: [] }
    const selecting = selectingCount.get(courseCode) ?? 0
    const all = bestCount === selecting
    coAttendance += bestCount
    if (all) fullSharedCourses += 1
    const keyParts = bestKey.split('.')
    shared.push({
      courseCode,
      sectionId: keyParts[0] ?? bestKey,
      cohort: keyParts[1],
      userIds: entry.userIds,
      userNames: entry.userNames,
      all,
      blocks: entry.blocks
    })
  }

  shared.sort((a, b) => a.courseCode.localeCompare(b.courseCode))
  return {
    score: fullSharedCourses * 1000 + coAttendance,
    fullSharedCourses,
    coAttendance,
    shared
  }
}

function evaluate(choice: Solution[], users: JointUserInput[]): Evaluation {
  return summarizePlan(users, choice)
}

function improve(
  start: Solution[],
  candidates: Solution[][],
  users: JointUserInput[],
  sweeps: number,
  deadline: number
): { choice: Solution[]; evaluation: Evaluation } {
  const choice = [...start]
  let evaluation = evaluate(choice, users)

  for (let sweep = 0; sweep < sweeps; sweep += 1) {
    if (Date.now() > deadline) break
    let changed = false
    for (let index = 0; index < users.length; index += 1) {
      if (Date.now() > deadline) break
      const list = candidates[index] ?? []
      let bestSolution = choice[index] as Solution
      let bestEvaluation = evaluation
      for (const candidate of list) {
        const trial = [...choice]
        trial[index] = candidate
        const trialEvaluation = evaluate(trial, users)
        if (
          trialEvaluation.score > bestEvaluation.score ||
          (trialEvaluation.score === bestEvaluation.score && candidate.score < bestSolution.score)
        ) {
          bestEvaluation = trialEvaluation
          bestSolution = candidate
        }
      }
      if (bestSolution !== choice[index]) {
        choice[index] = bestSolution
        evaluation = bestEvaluation
        changed = true
      }
    }
    if (!changed) break
  }

  return { choice, evaluation }
}

export function solveJoint(
  users: JointUserInput[],
  options: Partial<JointOptions> = {}
): JointResult {
  if (users.length === 0) {
    return { ok: false, reason: 'Chưa có tài khoản nào trong nhóm.' }
  }
  const ids = new Set<string>()
  for (const user of users) {
    if (!user.id || ids.has(user.id)) {
      return { ok: false, reason: 'Danh sách tài khoản không hợp lệ hoặc bị trùng.' }
    }
    ids.add(user.id)
    if (user.courses.length === 0) {
      return {
        ok: false,
        reason: `${user.name || user.id} chưa chọn môn học cần xếp lịch.`,
        suggestions: ['Chọn môn học cho từng người trước khi xếp lịch chung.']
      }
    }
  }

  const opts: Required<JointOptions> = { ...DEFAULTS, ...options }
  const startedAt = Date.now()
  const generationDeadline = startedAt + opts.generationBudgetMs
  const totalDeadline = startedAt + opts.totalBudgetMs

  const keySets = users.map((user) => supportedKeys(user))
  const commonKeys = new Map<string, Set<string>>()
  const courseUniverse = new Set(users.flatMap((user) => user.courses))
  for (const course of courseUniverse) {
    const counts = new Map<string, number>()
    for (const keys of keySets) {
      for (const key of keys.get(course) ?? []) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const shared = new Set(
      [...counts.entries()].filter(([, count]) => count >= 2).map(([key]) => key)
    )
    if (shared.size > 0) commonKeys.set(course, shared)
  }

  const candidates: Solution[][] = []
  for (const user of users) {
    const generated = generateCandidates(user, commonKeys, opts, generationDeadline)
    if (generated.solutions.length === 0) {
      return {
        ok: false,
        reason: `${user.name || user.id}: ${generated.reason ?? 'không có thời khóa biểu hợp lệ.'}`,
        suggestions: generated.suggestions ?? ['Bỏ bớt thời gian bận hoặc bỏ chọn môn.']
      }
    }
    candidates.push(generated.solutions)
  }

  const signature = (choice: Solution[]): string =>
    choice.map((solution) => solution.signature).join('||')
  const seenStarts = new Set<string>()

  let bestChoice: Solution[] = candidates.map((list) => list[0] as Solution)
  let bestEvaluation = evaluate(bestChoice, users)
  seenStarts.add(signature(bestChoice))

  const random = mulberry32(opts.seed)
  for (let restart = 0; restart < opts.restarts; restart += 1) {
    if (Date.now() > totalDeadline) break
    let start: Solution[]
    if (restart === 0) {
      start = bestChoice
    } else {
      start = candidates.map((list) => list[Math.floor(random() * list.length)] as Solution)
      const key = signature(start)
      if (seenStarts.has(key)) continue
      seenStarts.add(key)
    }
    const improved = improve(start, candidates, users, opts.sweeps, totalDeadline)
    if (
      improved.evaluation.score > bestEvaluation.score ||
      (improved.evaluation.score === bestEvaluation.score &&
        improved.choice.reduce((sum, solution) => sum + solution.score, 0) <
          bestChoice.reduce((sum, solution) => sum + solution.score, 0))
    ) {
      bestChoice = improved.choice
      bestEvaluation = improved.evaluation
    }
  }

  return {
    ok: true,
    plan: {
      users: users.map((user, index) => ({
        id: user.id,
        name: user.name,
        solution: bestChoice[index] as Solution
      })),
      shared: bestEvaluation.shared,
      score: bestEvaluation.score,
      fullSharedCourses: bestEvaluation.fullSharedCourses,
      coAttendance: bestEvaluation.coAttendance
    }
  }
}
