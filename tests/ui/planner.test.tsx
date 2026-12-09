import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Planner from '@renderer/screens/Planner'
import type { AppApi } from '@shared/ipc'
import type { Block } from '@shared/types'

function setApi(overrides: Partial<AppApi> = {}): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    getSemester: vi.fn(async () => ({ cache: null, stale: false })),
    refreshSemester: vi.fn(async () => ({ ok: true, view: { cache: null, stale: false } })),
    getBlocked: vi.fn(async () => []),
    saveBlocked: vi.fn(async () => true),
    runSolver: vi.fn(async () => ({ ok: true, result: { solutions: [], exhausted: true } })),
    getSectionAlternatives: vi.fn(async () => ({ ok: true, options: {} })),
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
    })),
    ...overrides
  }
  ;(window as unknown as { api: AppApi }).api = api
}

describe('UC-05 lưu/khôi phục ô bận qua IPC', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('khôi phục ô bận đã lưu khi mở lại', async () => {
    setApi({ getBlocked: vi.fn(async () => [{ day: 2, periods: [1] }]) })
    render(<Planner />)
    const cell = await screen.findByRole('button', { name: 'Thứ 2 tiết 1' })
    await waitFor(() => expect(cell).toHaveAttribute('aria-pressed', 'true'))
  })

  it('toggle ô bận và lưu lại', async () => {
    const saveBlocked = vi.fn(async (_cells: Block[]) => true)
    setApi({ getBlocked: vi.fn(async () => [{ day: 2, periods: [1] }]), saveBlocked })
    render(<Planner />)

    const first = await screen.findByRole('button', { name: 'Thứ 2 tiết 1' })
    await waitFor(() => expect(first).toHaveAttribute('aria-pressed', 'true'))

    fireEvent.click(screen.getByRole('button', { name: 'Thứ 3 tiết 2' }))
    await waitFor(() => expect(saveBlocked).toHaveBeenCalled())
    const last = saveBlocked.mock.calls.at(-1)?.[0]
    expect(last).toEqual(
      expect.arrayContaining([
        { day: 2, periods: [1] },
        { day: 3, periods: [2] }
      ])
    )
  })

  it('bỏ chọn tất cả xoá ô bận và lưu', async () => {
    const saveBlocked = vi.fn(async (_cells: Block[]) => true)
    setApi({ getBlocked: vi.fn(async () => [{ day: 2, periods: [1] }]), saveBlocked })
    render(<Planner />)

    const cell = await screen.findByRole('button', { name: 'Thứ 2 tiết 1' })
    await waitFor(() => expect(cell).toHaveAttribute('aria-pressed', 'true'))

    fireEvent.click(screen.getByRole('button', { name: 'Xoá tất cả thời gian bận' }))
    await waitFor(() => expect(saveBlocked).toHaveBeenLastCalledWith([]))
    expect(screen.getByRole('button', { name: 'Thứ 2 tiết 1' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })
})
