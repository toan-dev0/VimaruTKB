import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@renderer/App'
import type { AppApi, BootstrapResult } from '@shared/ipc'

function setApi(overrides: Partial<AppApi> = {}): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    autoLogin: vi.fn(async () => ({ ok: false })),
    getSemester: vi.fn(async () => ({ cache: null, stale: false })),
    refreshSemester: vi.fn(async () => ({ ok: true, view: { cache: null, stale: false } })),
    getBlocked: vi.fn(async () => []),
    saveBlocked: vi.fn(async () => true),
    runSolver: vi.fn(async () => ({ ok: true, result: { solutions: [], exhausted: true } })),
    openRegistration: vi.fn(async () => ({ ok: true })),
    exportReceipt: vi.fn(async () => ({ ok: true })),
    exportIcs: vi.fn(async () => ({ ok: true })),
    exportImage: vi.fn(async () => ({ ok: true })),
    getSettings: vi.fn(async () => ({ rememberLogin: false, keyringAvailable: true })),
    setRememberLogin: vi.fn(async (enabled: boolean) => ({
      rememberLogin: enabled,
      keyringAvailable: true
    })),
    clearData: vi.fn(async () => ({ ok: true })),
    listAccounts: vi.fn(async () => ({ accounts: [] })),
    addAccount: vi.fn(async () => ({ ok: false })),
    removeAccount: vi.fn(async () => true),
    ensureAccount: vi.fn(async () => ({ ok: false })),
    getAccountBlocked: vi.fn(async () => []),
    saveAccountBlocked: vi.fn(async () => true),
    solveJoint: vi.fn(async () => ({ ok: false })),
    getTeacherOptions: vi.fn(async () => ({ ok: true, options: {} })),
    getAccountTeacherOptions: vi.fn(async () => ({ ok: true, options: {} })),
    bootstrapData: vi.fn(async () => ({ ok: true })),
    ...overrides
  }
  ;(window as unknown as { api: AppApi }).api = api
}

describe('UC-15 tự động nạp dữ liệu sau đăng nhập', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('hiện màn hình chờ và tự bootstrap sau khi khôi phục phiên', async () => {
    let finish: (value: BootstrapResult) => void = () => undefined
    const pending = new Promise<BootstrapResult>((resolve) => {
      finish = resolve
    })
    const bootstrapData = vi.fn(async () => pending)
    setApi({ bootstrapData })
    render(<App />)

    expect(await screen.findByText('Đang tải dữ liệu…')).toBeInTheDocument()
    await waitFor(() => expect(bootstrapData).toHaveBeenCalledWith({ refresh: false }))

    finish({ ok: true, total: 15, loaded: 15, warnings: [] })
    expect(await screen.findByRole('button', { name: 'Dữ liệu kỳ' })).toBeInTheDocument()
  })

  it('báo lỗi và cho thử lại khi bootstrap thất bại', async () => {
    setApi({ bootstrapData: vi.fn(async () => ({ ok: false, message: 'Mất kết nối' })) })
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối')
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đăng nhập lại' })).toBeInTheDocument()
  })
})
