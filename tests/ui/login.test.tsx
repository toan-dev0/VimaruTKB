import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Login from '@renderer/screens/Login'
import type { AppApi, LoginProgress, LoginResult } from '@shared/ipc'

function fillForm(): void {
  fireEvent.change(screen.getByLabelText(/Tài khoản Vimaru/), { target: { value: 'SV001' } })
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'secret' } })
}

function setApi(login: AppApi['login']): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login,
    restoreSession: vi.fn(async () => false),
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
    }))
  }
  ;(window as unknown as { api: AppApi }).api = api
}

describe('UC-01 form đăng nhập', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('gửi mã sinh viên + mật khẩu, xoá mật khẩu khỏi form sau khi gửi', async () => {
    const login = vi.fn(async () => ({ ok: true }))
    setApi(login)
    const onSuccess = vi.fn()
    render(<Login onSuccess={onSuccess} />)

    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập Vimaru' }))

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({ studentId: 'SV001', password: 'secret' })
    })
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled()
    })
    expect((screen.getByLabelText('Mật khẩu') as HTMLInputElement).value).toBe('')
  })

  it('nêu rõ tài khoản Vimaru, cam kết bảo mật và có hiện/ẩn mật khẩu', () => {
    setApi(vi.fn(async () => ({ ok: true })))
    render(<Login />)

    expect(screen.getAllByText(/dktt\.vimaru\.edu\.vn/).length).toBeGreaterThan(0)
    expect(screen.getByText(/mặc định không lưu trên máy/)).toBeInTheDocument()

    const password = screen.getByLabelText('Mật khẩu') as HTMLInputElement
    expect(password.type).toBe('password')
    fireEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }))
    expect(password.type).toBe('text')
    fireEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }))
    expect(password.type).toBe('password')
  })

  it('hiển thị vị trí hàng đợi khi Vimaru có phòng chờ', async () => {
    let pushProgress: (progress: LoginProgress) => void = () => undefined
    const login = vi.fn(() => new Promise<LoginResult>(() => undefined))
    setApi(login)
    ;(window.api as AppApi).onLoginProgress = (callback) => {
      pushProgress = callback
      return () => undefined
    }
    render(<Login />)

    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập Vimaru' }))
    pushProgress({
      phase: 'queue',
      message: 'Bạn đang trong hàng đợi',
      position: '42',
      detail: 'Số thứ tự hiện tại.'
    })

    expect(await screen.findByText(/vị trí 42/)).toBeInTheDocument()
    expect(screen.getByText(/Số thứ tự hiện tại/)).toBeInTheDocument()
  })

  it('hiển thị lỗi khi đăng nhập sai', async () => {
    const login = vi.fn(async () => ({ ok: false, message: 'Sai mật khẩu' }))
    setApi(login)
    render(<Login />)

    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập Vimaru' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Sai mật khẩu')
  })
})
