import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ResultView from '@renderer/components/ResultView'
import type { Section } from '@shared/types'
import type { Solution } from '@services/solver'

const blocks = [{ day: 3, periods: [6, 7], room: '312-A4' }]
const section: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: ['TH1'],
  blocks,
  components: [],
  teacher: 'Nguyễn Vương Thịnh',
  full: false
}
const solution: Solution = {
  assignments: [{ courseCode: '17209', sectionId: 'N04', cohort: 'TH1', section, blocks }],
  score: 100,
  signature: '17209:N04.TH1'
}

function installApi(overrides: Record<string, unknown> = {}): void {
  ;(window as unknown as { api: unknown }).api = {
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
}

describe('UC-10 hành động trên kết quả', () => {
  afterEach(() => {
    delete (window as unknown as { api?: unknown }).api
    vi.restoreAllMocks()
  })

  it('xuất phiếu CSV với đúng dữ liệu lớp', async () => {
    const exportReceipt = vi.fn(async () => ({ ok: true, path: '/tmp/phieu.csv' }))
    installApi({ exportReceipt })
    render(<ResultView solution={solution} />)

    fireEvent.click(screen.getByRole('button', { name: 'Xuất phiếu Excel (CSV)' }))
    await waitFor(() => expect(exportReceipt).toHaveBeenCalled())
    expect(exportReceipt).toHaveBeenCalledWith({
      format: 'csv',
      assignments: [
        {
          courseCode: '17209',
          sectionId: 'N04',
          cohort: 'TH1',
          blocks,
          teacher: 'Nguyễn Vương Thịnh'
        }
      ]
    })
    expect(await screen.findByRole('status')).toHaveTextContent('/tmp/phieu.csv')
  })

  it('mở trang đăng ký khi có regId', async () => {
    const openRegistration = vi.fn(async () => ({ ok: true }))
    installApi({ openRegistration })
    render(<ResultView solution={solution} allowRegistration />)

    fireEvent.click(screen.getByRole('button', { name: 'Mở trang đăng ký Vimaru' }))
    await waitFor(() => expect(openRegistration).toHaveBeenCalled())
    expect(await screen.findByRole('status')).toHaveTextContent('Đã mở trang đăng ký')
  })

  it('chỉ đăng ký sau khi người dùng bấm nút xác nhận', async () => {
    const autoRegister = vi.fn(async () => ({
      ok: true,
      results: [{ courseCode: '17209', sectionId: 'N04', ok: true }],
      message: 'Đã bấm Đăng ký.'
    }))
    installApi({ autoRegister })
    render(
      <ResultView
        solution={solution}
        allowRegistration
        courseNames={{ '17209': 'Lý thuyết đồ thị' }}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
    expect(autoRegister).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Lý thuyết đồ thị')

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đăng ký' }))
    await waitFor(() => expect(autoRegister).toHaveBeenCalled())
    expect(autoRegister).toHaveBeenCalledWith(
      undefined,
      expect.arrayContaining([expect.objectContaining({ courseCode: '17209', sectionId: 'N04' })])
    )
    expect(await screen.findByRole('status')).toHaveTextContent('đã bấm Đăng ký')
  })

  it('huỷ xác nhận thì không gọi đăng ký', () => {
    const autoRegister = vi.fn()
    installApi({ autoRegister })
    render(<ResultView solution={solution} allowRegistration />)

    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))
    expect(autoRegister).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('ẩn nút mở trang đăng ký khi chưa có regId', () => {
    installApi()
    render(<ResultView solution={solution} />)
    expect(
      screen.queryByRole('button', { name: 'Mở trang đăng ký Vimaru' })
    ).not.toBeInTheDocument()
  })

  it('báo lỗi khi không xuất được phiếu', async () => {
    installApi({
      exportReceipt: vi.fn(async () => ({ ok: false, message: 'Đã huỷ lưu phiếu.' }))
    })
    render(<ResultView solution={solution} />)
    fireEvent.click(screen.getByRole('button', { name: 'Xuất phiếu dạng văn bản' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Đã huỷ lưu phiếu.')
  })

  it('xuất .ics với dữ liệu lớp hiện tại', async () => {
    const exportIcs = vi.fn(async () => ({ ok: true, path: '/tmp/tkb.ics' }))
    installApi({ exportIcs })
    render(<ResultView solution={solution} />)

    fireEvent.click(screen.getByRole('button', { name: 'Xuất lịch (.ics)' }))
    await waitFor(() => expect(exportIcs).toHaveBeenCalled())
    expect(exportIcs).toHaveBeenCalledWith({
      assignments: [
        {
          courseCode: '17209',
          sectionId: 'N04',
          cohort: 'TH1',
          blocks,
          teacher: 'Nguyễn Vương Thịnh'
        }
      ]
    })
    expect(await screen.findByRole('status')).toHaveTextContent('/tmp/tkb.ics')
  })
})
