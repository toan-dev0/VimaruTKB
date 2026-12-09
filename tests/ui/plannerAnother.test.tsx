import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Planner from '@renderer/screens/Planner'
import type { AppApi, SolvePayload } from '@shared/ipc'
import type { Section } from '@shared/types'
import type { Solution, SolveResult } from '@services/solver'

function makeSolution(sectionId: string, room: string, signature: string, day: number): Solution {
  const blocks = [{ day, periods: [6, 7], room }]
  const section: Section = {
    id: sectionId,
    courseCode: '17209',
    name: sectionId,
    cohorts: [],
    blocks,
    components: [{ name: sectionId, blocks, full: false }],
    teacher: 'Nguyễn Vương Thịnh',
    capacity: 40,
    enrolled: 7,
    full: false
  }
  return {
    assignments: [{ courseCode: '17209', sectionId, section, blocks }],
    score: 100,
    signature,
    layoutKey: `${day}-6|${day}-7`
  }
}

const first = makeSolution('N04', '312-A4', '17209:N04', 3)
const second = makeSolution('N05', '311-A4', '17209:N05', 5)

function setApi(runSolver: AppApi['runSolver']): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    getSemester: vi.fn(async () => ({ cache: null, stale: false })),
    refreshSemester: vi.fn(async () => ({ ok: true, view: { cache: null, stale: false } })),
    getBlocked: vi.fn(async () => []),
    saveBlocked: vi.fn(async () => true),
    runSolver,
    openRegistration: vi.fn(async () => ({ ok: true })),
    exportReceipt: vi.fn(async () => ({ ok: true, path: '/tmp/phieu.csv' })),
    exportIcs: vi.fn(async () => ({ ok: true, path: '/tmp/tkb.ics' })),
    exportImage: vi.fn(async () => ({ ok: true, path: '/tmp/tkb.png' })),
    getSettings: vi.fn(async () => ({ rememberLogin: false, keyringAvailable: true })),
    setRememberLogin: vi.fn(async (enabled: boolean) => ({
      rememberLogin: enabled,
      keyringAvailable: true
    })),
    clearData: vi.fn(async () => ({ ok: true })),
    autoLogin: vi.fn(async () => ({ ok: false })),
    switchAccount: vi.fn(async () => ({ ok: true })),
    listAccounts: vi.fn(async () => ({ accounts: [] })),
    addAccount: vi.fn(async () => ({ ok: false, message: 'e2e' })),
    removeAccount: vi.fn(async () => true),
    ensureAccount: vi.fn(async () => ({ ok: false })),
    getAccountBlocked: vi.fn(async () => []),
    saveAccountBlocked: vi.fn(async () => true),
    solveJoint: vi.fn(async () => ({ ok: false, message: 'e2e' })),
    getTeacherOptions: vi.fn(async () => ({ ok: true, options: {} })),
    getAccountTeacherOptions: vi.fn(async () => ({ ok: true, options: {} })),
    bootstrapData: vi.fn(async () => ({ ok: true })),
    onAuthExpired: vi.fn(() => () => undefined),
    getDonateState: vi.fn(async () => ({
      generationCount: 0,
      lastNoticeAt: null,
      dismissedForever: false,
      threshold: 3,
      cooldownMs: 600000
    })),
    recordDonationGeneration: vi.fn(async () => ({
      shouldNotify: false,
      state: {
        generationCount: 0,
        lastNoticeAt: null,
        dismissedForever: false,
        threshold: 3,
        cooldownMs: 600000
      }
    })),
    onUpdateStatus: vi.fn(() => () => undefined),
    getUpdateStatus: vi.fn(async () => ({ state: 'idle' as const })),
    checkForUpdates: vi.fn(async () => ({ state: 'idle' as const })),
    installUpdate: vi.fn(async () => undefined),
    dismissDonationNotices: vi.fn(async () => ({
      generationCount: 0,
      lastNoticeAt: null,
      dismissedForever: false,
      threshold: 3,
      cooldownMs: 600000
    }))
  }
  ;(window as unknown as { api: AppApi }).api = api
}

function planFor(payload: SolvePayload): SolveResult {
  const exclude = payload.excludeLayoutKeys ?? []
  if (exclude.includes(first.layoutKey!) && exclude.includes(second.layoutKey!)) {
    return {
      solutions: [],
      exhausted: true,
      reason: 'Đã hết phương án thời khóa biểu khác.'
    }
  }
  if (exclude.includes(first.layoutKey!)) {
    return { solutions: [second], exhausted: true }
  }
  return { solutions: [first], exhausted: false }
}

describe('UC-08 tạo phương án khác', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('mỗi lần bấm ra phương án chưa từng hiển thị', async () => {
    const runSolver = vi.fn(async (payload: SolvePayload) => ({
      ok: true,
      result: planFor(payload)
    }))
    setApi(runSolver)
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByText('312-A4')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tạo phương án khác' }))
    await waitFor(() => {
      expect(runSolver).toHaveBeenLastCalledWith({
        courses: ['17209'],
        blocked: [],
        exclude: [],
        excludeLayoutKeys: [first.layoutKey],
        distinctLayouts: true,
        teacherPreferences: {}
      })
    })
    expect(await screen.findByText('311-A4')).toBeInTheDocument()
    expect(screen.queryByText('312-A4')).not.toBeInTheDocument()
  })

  it('hiện nhiều khung giờ để chọn ngay, không phải bấm tạo nhiều lần', async () => {
    const runSolver = vi.fn(async () => ({
      ok: true,
      result: { solutions: [first, second], exhausted: true }
    }))
    setApi(runSolver)
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByText('Các khung giờ có thể chọn')).toBeInTheDocument()
    expect(await screen.findByText('312-A4')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Phương án 2/ }))
    expect(await screen.findByText('311-A4')).toBeInTheDocument()
    expect(screen.queryByText('312-A4')).not.toBeInTheDocument()
  })

  it('hết phương án thì báo rõ và giữ phương án hiện tại', async () => {
    const runSolver = vi.fn(async (payload: SolvePayload) => ({
      ok: true,
      result: planFor(payload)
    }))
    setApi(runSolver)
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await screen.findByText('312-A4')

    fireEvent.click(screen.getByRole('button', { name: 'Tạo phương án khác' }))
    await screen.findByText('311-A4')

    fireEvent.click(screen.getByRole('button', { name: 'Tạo phương án khác' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Đã hết phương án')
    expect(screen.getByText('311-A4')).toBeInTheDocument()
  })
})
