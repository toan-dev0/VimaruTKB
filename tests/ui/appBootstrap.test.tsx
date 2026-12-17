import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@renderer/App'
import { saveSelectedCourses } from '@renderer/uiState'
import type { AppApi, BootstrapResult } from '@shared/ipc'
import type { SemesterCache } from '@shared/types'

function setApi(overrides: Partial<AppApi> = {}): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    autoLogin: vi.fn(async () => ({ ok: false })),
    switchAccount: vi.fn(async () => ({ ok: true })),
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
    const { container } = render(<App />)

    expect(await screen.findByText('Đang tải dữ liệu…')).toBeInTheDocument()
    expect(container.querySelector('.spinner')).toBeTruthy()
    expect(container.querySelector('.loading-bar')).toBeTruthy()
    await waitFor(() => expect(bootstrapData).toHaveBeenCalledWith({ refresh: false }))

    finish({ ok: true, total: 15, loaded: 15, warnings: [] })
    expect(await screen.findByRole('button', { name: 'Môn học của tôi' })).toBeInTheDocument()
  })

  it('chưa tới đợt đăng ký vẫn vào app và cập nhật lịch sau', async () => {
    const cache: SemesterCache = {
      regId: 'r1',
      coursesUrl: 'https://dktt.vimaru.edu.vn/registration/r1/courses',
      fetchedAt: new Date().toISOString(),
      semesters: [
        {
          name: 'HỌC KỲ 4',
          courses: [
            {
              code: '17209',
              name: 'Lý thuyết đồ thị',
              credits: 3,
              status: 'open',
              semester: 'HỌC KỲ 4',
              kind: 'required'
            }
          ]
        }
      ],
      sections: {}
    }
    let refreshed = false
    const bootstrapData = vi.fn(async (options?: { refresh?: boolean; remaining?: boolean }) => {
      if (options?.remaining) {
        return { ok: true, total: 0, loaded: 0, failed: [], noClasses: [], warnings: [] }
      }
      if (options?.refresh) {
        refreshed = true
        return { ok: true, total: 1, loaded: 1, failed: [], noClasses: [], warnings: [] }
      }
      return {
        ok: false,
        notOpen: true,
        message: 'Chưa tới đợt đăng ký. Bạn vẫn có thể vào app.'
      }
    })
    const getSemester = vi.fn(async () => ({
      cache: refreshed ? cache : null,
      stale: false
    }))
    setApi({ bootstrapData, getSemester })
    render(<App />)

    expect(await screen.findByRole('button', { name: 'Môn học của tôi' })).toBeInTheDocument()
    expect(screen.getByText(/Chưa tới đợt đăng ký/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Cập nhật lịch' })[0]!)

    await waitFor(() => expect(bootstrapData).toHaveBeenCalledWith({ refresh: true }))
    expect(await screen.findByText('Lý thuyết đồ thị')).toBeInTheDocument()
    expect(screen.queryByText(/Chưa tới đợt đăng ký/)).not.toBeInTheDocument()
  })

  it('vào app sau học kỳ hiện tại và tải tiếp các kỳ còn lại ở nền', async () => {
    let finishRemaining: (value: BootstrapResult) => void = () => undefined
    const remaining = new Promise<BootstrapResult>((resolve) => {
      finishRemaining = resolve
    })
    const bootstrapData = vi.fn(async (options?: { remaining?: boolean }) =>
      options?.remaining
        ? remaining
        : {
            ok: true,
            total: 3,
            loaded: 3,
            semester: 'HỌC KỲ 4',
            failed: [],
            noClasses: [],
            warnings: []
          }
    )
    setApi({ bootstrapData })
    render(<App />)

    expect(await screen.findByRole('button', { name: 'Môn học của tôi' })).toBeInTheDocument()
    expect(await screen.findByText(/Đang tải dữ liệu các học kỳ còn lại/)).toBeInTheDocument()

    finishRemaining({
      ok: true,
      total: 10,
      loaded: 10,
      failed: [],
      noClasses: [],
      warnings: []
    })
    expect(await screen.findByText(/Phiên đăng nhập được giữ/)).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText(/Đang tải dữ liệu các học kỳ còn lại/)).not.toBeInTheDocument()
    )
  })

  it('hiện banner và cho khởi động lại khi đã tải bản cập nhật', async () => {
    const installUpdate = vi.fn(async () => undefined)
    setApi({
      restoreSession: vi.fn(async () => false),
      autoLogin: vi.fn(async () => ({ ok: false })),
      getUpdateStatus: vi.fn(async () => ({ state: 'downloaded' as const, version: '0.2.0' })),
      installUpdate
    })
    render(<App />)
    expect(await screen.findByText(/Đã tải bản cập nhật v0.2.0/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Khởi động lại' }))
    await waitFor(() => expect(installUpdate).toHaveBeenCalled())
  })

  it('thanh ủng hộ luôn hiện và mở được hộp thoại QR', async () => {
    const dismissDonationNotices = vi.fn(async () => ({
      generationCount: 0,
      lastNoticeAt: null,
      dismissedForever: true,
      threshold: 3,
      cooldownMs: 600000
    }))
    setApi({
      restoreSession: vi.fn(async () => false),
      autoLogin: vi.fn(async () => ({ ok: false })),
      dismissDonationNotices
    })
    render(<App />)

    const donateButton = await screen.findByRole('button', { name: 'Ủng hộ VIMARU TKB' })
    fireEvent.click(donateButton)
    expect(screen.getByRole('dialog', { name: 'Ủng hộ VIMARU TKB' })).toBeInTheDocument()
    expect(screen.getByAltText('Mã QR ủng hộ VIMARU TKB')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Không nhắc lại' }))
    await waitFor(() => expect(dismissDonationNotices).toHaveBeenCalled())
  })

  it('nêu tên môn chưa mở lớp thay vì cảnh báo chung', async () => {
    setApi({
      bootstrapData: vi.fn(async () => ({
        ok: true,
        total: 14,
        loaded: 11,
        semester: 'HỌC KỲ 4',
        noClasses: ['Kỹ thuật bơi lội', 'Kỹ thuật cầu lông', 'Kỹ thuật bóng đá'],
        failed: [],
        warnings: []
      }))
    })
    render(<App />)
    expect(await screen.findByText(/Kỹ thuật bơi lội/)).toBeInTheDocument()
    expect(screen.getByText(/chưa mở lớp trong đợt này/)).toBeInTheDocument()
  })

  it('khôi phục môn đã chọn đã lưu thay vì chọn mặc định', async () => {
    const course = {
      code: 'A1',
      name: 'Môn A',
      credits: 3,
      status: 'open' as const,
      semester: 'HỌC KỲ 4',
      kind: 'required' as const
    }
    saveSelectedCourses('r1', [])
    setApi({
      bootstrapData: vi.fn(async () => ({ ok: true })),
      getSemester: vi.fn(async () => ({
        cache: {
          regId: 'r1',
          coursesUrl: '',
          fetchedAt: new Date().toISOString(),
          semesters: [{ name: 'HỌC KỲ 4', courses: [course] }],
          sections: {}
        },
        stale: false
      }))
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Chọn môn đăng ký' }))
    expect(await screen.findByLabelText('Chọn môn Môn A')).not.toBeChecked()
  })

  it('giữ kết quả xếp lịch khi chuyển tab', async () => {
    const course = {
      code: 'A1',
      name: 'Môn A',
      credits: 3,
      status: 'open' as const,
      semester: 'HỌC KỲ 4',
      kind: 'required' as const
    }
    const blocks = [{ day: 2, periods: [1, 2], room: 'P1' }]
    const section = {
      id: 'N01',
      courseCode: 'A1',
      name: 'N01',
      cohorts: [],
      blocks,
      components: [{ name: 'N01', blocks, full: false }],
      full: false
    }
    setApi({
      bootstrapData: vi.fn(async () => ({ ok: true })),
      getSemester: vi.fn(async () => ({
        cache: {
          regId: 'r1',
          coursesUrl: '',
          fetchedAt: new Date().toISOString(),
          semesters: [{ name: 'HỌC KỲ 4', courses: [course] }],
          sections: {}
        },
        stale: false
      })),
      runSolver: vi.fn(async () => ({
        ok: true,
        result: {
          solutions: [
            {
              assignments: [{ courseCode: 'A1', sectionId: 'N01', section, blocks }],
              score: 1,
              signature: 'A1:N01'
            }
          ],
          exhausted: true
        }
      }))
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Xếp thời khóa biểu' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByText('Thông tin lớp học')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Chọn môn đăng ký' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xếp thời khóa biểu' }))
    expect(screen.getByText('Thông tin lớp học')).toBeInTheDocument()
  })

  it('tự chuyển về màn hình đăng nhập khi phiên hết hạn', async () => {
    let expire: (() => void) | undefined
    setApi({
      bootstrapData: vi.fn(async () => ({ ok: true, total: 1, loaded: 1, warnings: [] })),
      onAuthExpired: vi.fn((callback: () => void) => {
        expire = callback
        return () => undefined
      })
    })
    render(<App />)
    await screen.findByRole('button', { name: 'Môn học của tôi' })
    act(() => expire?.())
    expect(await screen.findByRole('button', { name: 'Đăng nhập Vimaru' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Phiên đăng nhập đã hết hạn')
  })

  it('bootstrap báo hết phiên cũng đưa về đăng nhập', async () => {
    setApi({
      bootstrapData: vi.fn(async () => ({
        ok: false,
        sessionExpired: true,
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      }))
    })
    render(<App />)
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Phiên đăng nhập đã hết hạn')
      expect(screen.getByRole('button', { name: 'Đăng nhập Vimaru' })).toBeInTheDocument()
    })
  })

  it('báo lỗi và cho thử lại khi bootstrap thất bại', async () => {
    setApi({ bootstrapData: vi.fn(async () => ({ ok: false, message: 'Mất kết nối' })) })
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối')
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đăng nhập lại' })).toBeInTheDocument()
  })
})
