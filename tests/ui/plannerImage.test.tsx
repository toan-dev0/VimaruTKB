import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Planner from '@renderer/screens/Planner'
import type { AppApi } from '@shared/ipc'
import type { Section } from '@shared/types'
import type { Solution } from '@services/solver'

function setApi(exportImage: AppApi['exportImage']): void {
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
    exportImage,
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

const blocks = [{ day: 2, periods: [1], room: 'A1' }]
const section: Section = {
  id: 'N01',
  courseCode: '17209',
  name: 'N01',
  cohorts: [],
  blocks,
  components: [{ name: 'N01', blocks, full: false }],
  teacher: 'GV A',
  full: false
}
const solution: Solution = {
  assignments: [{ courseCode: '17209', sectionId: 'N01', section, blocks }],
  score: 1,
  signature: '17209:N01'
}

describe('UC-11 xuất ảnh lưới TKB', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('gửi vùng chụp của lưới và hiển thị đường dẫn ảnh', async () => {
    const exportImage = vi.fn(
      async (_rect: { x: number; y: number; width: number; height: number }) => ({
        ok: true,
        path: '/tmp/tkb.png'
      })
    )
    setApi(exportImage)
    ;(window as unknown as { api: AppApi }).api.runSolver = vi.fn(async () => ({
      ok: true,
      result: { solutions: [solution], exhausted: true }
    }))
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await screen.findByText('Thông tin lớp học')
    fireEvent.click(screen.getByRole('button', { name: 'Xuất ảnh thời khóa biểu' }))
    await waitFor(() => expect(exportImage).toHaveBeenCalled())
    const rect = exportImage.mock.calls[0]?.[0]
    expect(rect).toEqual(
      expect.objectContaining({
        x: expect.any(Number),
        y: expect.any(Number),
        width: expect.any(Number),
        height: expect.any(Number)
      })
    )
    expect(await screen.findByRole('status')).toHaveTextContent('/tmp/tkb.png')
  })

  it('không đưa chữ Bận vào ảnh xuất và khôi phục lại sau khi xuất', async () => {
    let busyTextDuringExport = true
    const exportImage = vi.fn(async () => {
      busyTextDuringExport = screen.queryAllByText('Bận').length > 0
      return { ok: true, path: '/tmp/tkb.png' }
    })
    setApi(exportImage)
    const api = (window as unknown as { api: AppApi }).api
    api.getBlocked = vi.fn(async () => [{ day: 4, periods: [5] }])
    api.runSolver = vi.fn(async () => ({
      ok: true,
      result: { solutions: [solution], exhausted: true }
    }))
    render(<Planner selectedCourses={['17209']} />)

    await screen.findByRole('button', { name: 'Thứ 4 tiết 5' })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Thứ 4 tiết 5' })).toHaveTextContent('Bận')
    )

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await screen.findByText('Thông tin lớp học')
    fireEvent.click(screen.getByRole('button', { name: 'Xuất ảnh thời khóa biểu' }))
    await waitFor(() => expect(exportImage).toHaveBeenCalled())

    expect(busyTextDuringExport).toBe(false)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Thứ 4 tiết 5' })).toHaveTextContent('Bận')
    )
  })
})
