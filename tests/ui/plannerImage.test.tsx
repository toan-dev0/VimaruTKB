import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Planner from '@renderer/screens/Planner'
import type { AppApi } from '@shared/ipc'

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
    openRegistration: vi.fn(async () => ({ ok: true })),
    exportReceipt: vi.fn(async () => ({ ok: true, path: '/tmp/phieu.csv' })),
    exportIcs: vi.fn(async () => ({ ok: true, path: '/tmp/tkb.ics' })),
    exportImage,
    getSettings: vi.fn(async () => ({ rememberLogin: false, keyringAvailable: true })),
    setRememberLogin: vi.fn(async (enabled: boolean) => ({ rememberLogin: enabled, keyringAvailable: true })),
    clearData: vi.fn(async () => ({ ok: true })),
    autoLogin: vi.fn(async () => ({ ok: false })),
    listAccounts: vi.fn(async () => ({ accounts: [] })),
    addAccount: vi.fn(async () => ({ ok: false, message: "e2e" })),
    removeAccount: vi.fn(async () => true),
    ensureAccount: vi.fn(async () => ({ ok: false })),
    getAccountBlocked: vi.fn(async () => []),
    saveAccountBlocked: vi.fn(async () => true),
    solveJoint: vi.fn(async () => ({ ok: false, message: "e2e" })),
    getTeacherOptions: vi.fn(async () => ({ ok: true, options: {} })),
    getAccountTeacherOptions: vi.fn(async () => ({ ok: true, options: {} })),
    bootstrapData: vi.fn(async () => ({ ok: true })),
    onAuthExpired: vi.fn(() => () => undefined),
  }
  ;(window as unknown as { api: AppApi }).api = api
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
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Xuất ảnh TKB' }))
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
})
