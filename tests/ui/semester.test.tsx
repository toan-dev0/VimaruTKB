import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Semester from '@renderer/screens/Semester'
import type { AppApi } from '@shared/ipc'
import type { Course, SemesterCache } from '@shared/types'

function makeCache(extraCourse?: {
  code: string
  name: string
  kind?: 'required' | 'elective'
}): SemesterCache {
  const hk4Courses: Course[] = [
    {
      code: '17209',
      name: 'Lý thuyết đồ thị',
      credits: 3,
      status: 'open' as const,
      semester: 'HỌC KỲ 4',
      kind: 'required' as const
    },
    {
      code: '25105',
      name: 'Anh văn cơ bản 3',
      credits: 4,
      status: 'passed' as const,
      semester: 'HỌC KỲ 4',
      kind: 'required' as const
    }
  ]
  if (extraCourse) {
    hk4Courses.push({
      code: extraCourse.code,
      name: extraCourse.name,
      credits: 3,
      status: 'open' as const,
      semester: 'HỌC KỲ 4',
      kind: extraCourse.kind ?? 'required'
    })
  }
  return {
    regId: 'abc123',
    coursesUrl: 'https://dktt.vimaru.edu.vn/registration/abc123/courses',
    fetchedAt: '2026-12-09T00:00:00.000Z',
    semesters: [
      { name: 'HỌC KỲ 4', courses: hk4Courses },
      {
        name: 'HỌC KỲ 8',
        courses: [
          {
            code: '17901',
            name: 'Thực tập tốt nghiệp',
            credits: 4,
            status: 'notEligible',
            semester: 'HỌC KỲ 8',
            kind: 'required'
          }
        ]
      }
    ],
    sections: {}
  }
}

function setApi(overrides: Partial<AppApi> = {}): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    getSemester: vi.fn(async () => ({ cache: makeCache(), stale: false })),
    refreshSemester: vi.fn(async () => ({
      ok: true,
      view: { cache: makeCache(), stale: false }
    })),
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

describe('UC-04 màn hình dữ liệu kỳ học', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('render danh sách môn theo kỳ và chuyển kỳ', async () => {
    setApi()
    render(<Semester />)

    expect(await screen.findByText('Lý thuyết đồ thị')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Học kỳ'), { target: { value: 'HỌC KỲ 8' } })
    expect(screen.getByText('Thực tập tốt nghiệp')).toBeInTheDocument()
    expect(screen.queryByText('Lý thuyết đồ thị')).not.toBeInTheDocument()
  })

  it('phân biệt học phần bắt buộc và tự chọn, lọc theo loại', async () => {
    setApi({
      getSemester: vi.fn(async () => ({
        cache: makeCache({
          code: '17414',
          name: 'Quản lý dự án Công nghệ thông tin',
          kind: 'elective' as const
        }),
        stale: false
      }))
    })
    render(<Semester />)

    expect(await screen.findByText('2 bắt buộc · 1 tự chọn')).toBeInTheDocument()
    expect(screen.getAllByText('Bắt buộc').length).toBeGreaterThan(0)
    expect(screen.getByText('Tự chọn')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Tự chọn (1)' }))
    expect(screen.getByText('Quản lý dự án Công nghệ thông tin')).toBeInTheDocument()
    expect(screen.queryByText('Lý thuyết đồ thị')).not.toBeInTheDocument()
  })

  it('hiển thị trạng thái Đã đạt / Không đủ điều kiện', async () => {
    setApi()
    render(<Semester />)
    expect(await screen.findByText('Đã đạt')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Học kỳ'), { target: { value: 'HỌC KỲ 8' } })
    expect(screen.getByText('Không đủ điều kiện')).toBeInTheDocument()
  })

  it('làm mới cập nhật danh sách', async () => {
    const refreshSemester = vi.fn(async () => ({
      ok: true,
      view: { cache: makeCache({ code: '17439', name: 'Môn mới' }), stale: false }
    }))
    setApi({ refreshSemester })
    render(<Semester />)

    await screen.findByText('Lý thuyết đồ thị')
    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật' }))
    await waitFor(() => expect(refreshSemester).toHaveBeenCalled())
    expect(await screen.findByText('Môn mới')).toBeInTheDocument()
  })

  it('lỗi mạng giữ dữ liệu cũ và hiện banner', async () => {
    const refreshSemester = vi.fn(async () => ({
      ok: false,
      view: { cache: makeCache(), stale: false },
      message: 'Không kết nối được tới dktt.vimaru.edu.vn.'
    }))
    setApi({ refreshSemester })
    render(<Semester />)

    await screen.findByText('Lý thuyết đồ thị')
    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được')
    expect(screen.getByText('Lý thuyết đồ thị')).toBeInTheDocument()
  })
})
