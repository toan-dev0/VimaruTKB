import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SelectCourses from '@renderer/screens/SelectCourses'
import { defaultSelectedForSemester } from '@renderer/selection'
import type { AppApi } from '@shared/ipc'
import type { SemesterCache } from '@shared/types'

const cache: SemesterCache = {
  regId: 'abc123',
  coursesUrl: '',
  fetchedAt: '2026-12-09T00:00:00.000Z',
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
        },
        {
          code: '25105',
          name: 'Anh văn cơ bản 3',
          credits: 4,
          status: 'passed',
          semester: 'HỌC KỲ 4',
          kind: 'required'
        },
        {
          code: '17901',
          name: 'Thực tập tốt nghiệp',
          credits: 4,
          status: 'notEligible',
          semester: 'HỌC KỲ 4',
          kind: 'required'
        },
        {
          code: '17414',
          name: 'Quản lý dự án Công nghệ thông tin',
          credits: 3,
          status: 'open',
          semester: 'HỌC KỲ 4',
          kind: 'elective'
        },
        {
          code: '27101',
          name: 'Kỹ thuật bơi lội',
          credits: 1,
          status: 'open',
          semester: 'HỌC KỲ 4',
          kind: 'elective'
        },
        {
          code: '27102',
          name: 'Kỹ thuật điền kinh',
          credits: 1,
          status: 'open',
          semester: 'HỌC KỲ 4',
          kind: 'elective'
        }
      ]
    },
    {
      name: 'HỌC KỲ 8',
      courses: [
        {
          code: '17801',
          name: 'Đồ án tốt nghiệp',
          credits: 4,
          status: 'open',
          semester: 'HỌC KỲ 8',
          kind: 'required'
        }
      ]
    }
  ],
  sections: {}
}

function setApi(): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    getSemester: vi.fn(async () => ({ cache, stale: false })),
    refreshSemester: vi.fn(async () => ({ ok: true, view: { cache, stale: false } })),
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

function Harness(): React.JSX.Element {
  const [selected, setSelected] = useState<string[]>(
    defaultSelectedForSemester(cache.semesters[0]!)
  )
  return <SelectCourses selected={selected} onChange={setSelected} />
}

describe('UC-06 màn hình chọn môn', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('render checklist, mặc định tick môn bắt buộc, khoá môn không hợp lệ', async () => {
    setApi()
    render(<Harness />)
    expect(await screen.findByRole('checkbox', { name: 'Chọn môn Lý thuyết đồ thị' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Chọn môn Kỹ thuật bơi lội' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Chọn môn Anh văn cơ bản 3' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'Chọn môn Thực tập tốt nghiệp' })).toBeDisabled()
  })

  it('phân nhóm bắt buộc/tự chọn và không tick sẵn môn tự chọn', async () => {
    setApi()
    render(<Harness />)
    expect(await screen.findByRole('heading', { name: 'Môn bắt buộc (3)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Môn tự chọn (3)' })).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: 'Chọn môn Quản lý dự án Công nghệ thông tin' })
    ).not.toBeChecked()
  })

  it('cảnh báo khi bỏ môn bắt buộc và chọn lại nhanh', async () => {
    setApi()
    render(<Harness />)
    const required = await screen.findByRole('checkbox', {
      name: 'Chọn môn Lý thuyết đồ thị'
    })
    fireEvent.click(required)
    expect(await screen.findByText(/Bạn đang bỏ 1 môn bắt buộc/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Chọn môn bắt buộc' }))
    await waitFor(() => expect(required).toBeChecked())
  })

  it('nhóm thể thao loại trừ lẫn nhau', async () => {
    setApi()
    render(<Harness />)
    const sports1 = await screen.findByRole('checkbox', { name: 'Chọn môn Kỹ thuật bơi lội' })
    const sports2 = screen.getByRole('checkbox', { name: 'Chọn môn Kỹ thuật điền kinh' })
    fireEvent.click(sports1)
    await waitFor(() => expect(sports1).toBeChecked())
    fireEvent.click(sports2)
    await waitFor(() => expect(sports2).toBeChecked())
    expect(sports1).not.toBeChecked()
  })

  it('giữ môn đã chọn khi chuyển sang học kỳ khác và chọn thêm', async () => {
    setApi()
    render(<Harness />)
    await screen.findByRole('checkbox', { name: 'Chọn môn Lý thuyết đồ thị' })

    fireEvent.click(screen.getByRole('tab', { name: /HỌC KỲ 8/ }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Chọn môn Đồ án tốt nghiệp' }))

    expect(screen.getByText('Môn đã chọn (2)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /HỌC KỲ 4/ }))
    expect(screen.getByRole('checkbox', { name: 'Chọn môn Lý thuyết đồ thị' })).toBeChecked()
    expect(screen.getByLabelText('Bỏ chọn Đồ án tốt nghiệp')).toBeInTheDocument()
  })

  it('môn không hợp lệ không tick được', async () => {
    setApi()
    render(<Harness />)
    const locked = await screen.findByRole('checkbox', { name: 'Chọn môn Anh văn cơ bản 3' })
    fireEvent.click(locked)
    expect(locked).not.toBeChecked()
  })
})
