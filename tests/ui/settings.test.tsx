import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Settings from '@renderer/screens/Settings'
import type { AppApi, SettingsView } from '@shared/ipc'

function setApi(overrides: Partial<AppApi> = {}): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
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
    getSemester: vi.fn(async () => ({ cache: null, stale: false })),
    refreshSemester: vi.fn(async () => ({ ok: true, view: { cache: null, stale: false } })),
    getBlocked: vi.fn(async () => []),
    saveBlocked: vi.fn(async () => true),
    runSolver: vi.fn(async () => ({ ok: true, result: { solutions: [], exhausted: true } })),
    getSectionAlternatives: vi.fn(async () => ({ ok: true, options: {} })),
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
    ...overrides
  }
  ;(window as unknown as { api: AppApi }).api = api
}

const enabledView: SettingsView = { rememberLogin: false, keyringAvailable: true }

describe('UC-12 màn hình cài đặt', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('bật nhớ đăng nhập và hiển thị thông báo', async () => {
    const setRememberLogin = vi.fn(async (enabled: boolean) => ({
      rememberLogin: enabled,
      keyringAvailable: true
    }))
    setApi({ getSettings: vi.fn(async () => enabledView), setRememberLogin })
    render(<Settings />)

    const checkbox = await screen.findByLabelText(/Ghi nhớ đăng nhập/)
    expect(checkbox).not.toBeChecked()
    fireEvent.click(checkbox)
    await waitFor(() => expect(setRememberLogin).toHaveBeenCalledWith(true))
    expect(await screen.findByRole('status')).toHaveTextContent('Đã bật nhớ đăng nhập')
  })

  it('có nút Đăng xuất và gọi đăng xuất tài khoản', async () => {
    const onSwitchAccount = vi.fn(async () => ({ ok: true }))
    setApi()
    render(<Settings onSwitchAccount={onSwitchAccount} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }))
    await waitFor(() => expect(onSwitchAccount).toHaveBeenCalled())
  })

  it('cảnh báo khi OS keyring không khả dụng', async () => {
    setApi({
      getSettings: vi.fn(async () => ({ rememberLogin: false, keyringAvailable: false }))
    })
    render(<Settings />)
    expect(
      await screen.findByText(/Kho bảo mật của hệ điều hành không khả dụng/)
    ).toBeInTheDocument()
  })

  it('xoá dữ liệu cục bộ sau khi xác nhận', async () => {
    const clearData = vi.fn(async () => ({ ok: true }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    setApi({ clearData })
    render(<Settings />)

    fireEvent.click(await screen.findByRole('button', { name: 'Xoá dữ liệu trên máy này' }))
    await waitFor(() => expect(clearData).toHaveBeenCalled())
    expect(await screen.findByRole('status')).toHaveTextContent('Đã xoá dữ liệu trên máy này.')
  })

  it('không xoá khi người dùng huỷ xác nhận', async () => {
    const clearData = vi.fn(async () => ({ ok: true }))
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    setApi({ clearData })
    render(<Settings />)

    fireEvent.click(await screen.findByRole('button', { name: 'Xoá dữ liệu trên máy này' }))
    expect(clearData).not.toHaveBeenCalled()
  })

  it('hiển thị lỗi cài cập nhật chi tiết', async () => {
    setApi({
      getUpdateStatus: vi.fn(async () => ({
        state: 'error' as const,
        message: 'Không cài được bản cập nhật: không có quyền ghi.'
      }))
    })
    render(<Settings />)

    expect(await screen.findByText(/Không cài được bản cập nhật/)).toBeInTheDocument()
  })
})
