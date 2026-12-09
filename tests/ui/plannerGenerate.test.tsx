import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Planner from '@renderer/screens/Planner'
import type { AppApi, SolvePayload } from '@shared/ipc'
import type { Section } from '@shared/types'
import type { Solution } from '@services/solver'

const blocks = [{ day: 3, periods: [6, 7], room: '312-A4' }]
const section: Section = {
  id: 'N04',
  courseCode: '17209',
  name: 'N04',
  cohorts: ['TH1'],
  blocks,
  components: [
    { name: 'N04.TH1', cohort: 'TH1', blocks, teacher: 'Nguyễn Vương Thịnh', full: false }
  ],
  teacher: 'Nguyễn Vương Thịnh',
  capacity: 40,
  enrolled: 7,
  full: false
}

const solution: Solution = {
  assignments: [{ courseCode: '17209', sectionId: 'N04', cohort: 'TH1', section, blocks }],
  score: 100,
  signature: '17209:N04.TH1'
}

function setApi(runSolver: AppApi['runSolver']): void {
  const api: AppApi = {
    ping: vi.fn(async () => 'pong'),
    getVersion: vi.fn(async () => '0.1.0'),
    login: vi.fn(async () => ({ ok: true })),
    restoreSession: vi.fn(async () => true),
    getSemester: vi.fn(async () => ({ cache: null, stale: false })),
    refreshSemester: vi.fn(async () => ({ ok: true, view: { cache: null, stale: false } })),
    getBlocked: vi.fn(async () => []),
    saveBlocked: vi.fn(async () => true),
    runSolver,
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

describe('UC-07 tạo thời khóa biểu', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('luồng chuẩn hiển thị phương án kèm phòng và giảng viên', async () => {
    const runSolver = vi.fn(async () => ({
      ok: true,
      result: { solutions: [solution], exhausted: true }
    }))
    setApi(runSolver)
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await waitFor(() => expect(runSolver).toHaveBeenCalled())

    expect(await screen.findByText(/312-A4/)).toBeInTheDocument()
    expect(screen.getByText('Nguyễn Vương Thịnh')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xuất ảnh thời khóa biểu' })).toBeEnabled()
    expect(screen.getByText('N04.TH1')).toBeInTheDocument()
    expect(document.querySelector('.capture-area table.result-table')).not.toBeNull()
    expect(document.querySelector('.capture-area .result-actions')).toBeNull()
    expect(document.querySelector('.capture-area .export-head h3')).toHaveTextContent(
      'Thời khóa biểu tuần'
    )
    expect(document.querySelector('.capture-area .export-date')).toHaveTextContent('Ngày tạo:')
    expect(document.querySelector('.capture-area .export-foot')).toHaveTextContent('VIMARU TKB')
  })

  it('vô nghiệm có thông báo và gợi ý nới ràng buộc', async () => {
    const runSolver = vi.fn(async () => ({
      ok: true,
      result: {
        solutions: [],
        exhausted: true,
        reason: 'Không tìm được thời khóa biểu hợp lệ.',
        suggestions: ['Bỏ bớt ô bận']
      }
    }))
    setApi(runSolver)
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tìm được')
    expect(screen.getByText('Bỏ bớt ô bận')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xuất ảnh thời khóa biểu' })).toBeDisabled()
  })

  it('báo lỗi khi IPC thất bại', async () => {
    setApi(vi.fn(async () => ({ ok: false, message: 'Phiên đăng nhập đã hết hạn.' })))
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Phiên đăng nhập đã hết hạn.')
  })

  it('gửi giáo viên mong muốn/không mong muốn vào bộ giải', async () => {
    const runSolver = vi.fn(async (_payload: SolvePayload) => ({
      ok: true,
      result: { solutions: [solution], exhausted: true }
    }))
    setApi(runSolver)
    ;(window as unknown as { api: AppApi }).api.getTeacherOptions = vi.fn(async () => ({
      ok: true,
      options: { '17209': ['GV A', 'GV B'] }
    }))
    render(<Planner selectedCourses={['17209']} />)

    fireEvent.click(screen.getByText('Chọn giảng viên (không bắt buộc)'))
    const chip = await screen.findByRole('button', { name: /GV B/ })
    fireEvent.click(chip)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await waitFor(() =>
      expect(runSolver).toHaveBeenLastCalledWith(
        expect.objectContaining({
          teacherPreferences: { '17209': { prefer: ['GV B'], avoid: [] } }
        })
      )
    )

    fireEvent.click(screen.getByRole('button', { name: /GV B/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await waitFor(() =>
      expect(runSolver).toHaveBeenLastCalledWith(
        expect.objectContaining({
          teacherPreferences: { '17209': { prefer: [], avoid: ['GV B'] } }
        })
      )
    )
  })

  it('chỉ đếm lần tạo đầu tiên và báo ủng hộ khi đủ điều kiện', async () => {
    const runSolver = vi.fn(async () => ({
      ok: true,
      result: { solutions: [solution], exhausted: true }
    }))
    setApi(runSolver)
    const recordDonationGeneration = vi.fn(async () => ({
      shouldNotify: true,
      state: {
        generationCount: 0,
        lastNoticeAt: '2026-12-09T10:00:00.000Z',
        dismissedForever: false,
        threshold: 3,
        cooldownMs: 600000
      }
    }))
    ;(window as unknown as { api: AppApi }).api.recordDonationGeneration = recordDonationGeneration
    const onDonationPrompt = vi.fn()
    render(<Planner selectedCourses={['17209']} onDonationPrompt={onDonationPrompt} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await waitFor(() => expect(recordDonationGeneration).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(onDonationPrompt).toHaveBeenCalledTimes(1))
  })

  it('không đếm khi vô nghiệm', async () => {
    const recordDonationGeneration = vi.fn(async () => ({
      shouldNotify: false,
      state: {
        generationCount: 0,
        lastNoticeAt: null,
        dismissedForever: false,
        threshold: 3,
        cooldownMs: 600000
      }
    }))
    setApi(
      vi.fn(async () => ({
        ok: true,
        result: { solutions: [], exhausted: true, reason: 'Không tìm được.' }
      }))
    )
    ;(window as unknown as { api: AppApi }).api.recordDonationGeneration = recordDonationGeneration
    render(<Planner selectedCourses={['17209']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    await screen.findByRole('alert')
    expect(recordDonationGeneration).not.toHaveBeenCalled()
  })

  it('hiển thị lớp khác cùng khung giờ và cho đổi lớp', async () => {
    const runSolver = vi.fn(async () => ({
      ok: true,
      result: { solutions: [solution], exhausted: true }
    }))
    setApi(runSolver)
    const alternativeSection: Section = {
      ...section,
      id: 'N05',
      name: 'N05',
      teacher: 'Giảng viên B',
      components: [{ name: 'N05.TH1', cohort: 'TH1', blocks, teacher: 'Giảng viên B', full: false }]
    }
    ;(window as unknown as { api: AppApi }).api.getSectionAlternatives = vi.fn(async () => ({
      ok: true,
      options: {
        '17209': [
          {
            courseCode: '17209',
            sectionId: 'N04',
            cohort: 'TH1',
            section,
            blocks,
            teacher: 'Nguyễn Vương Thịnh'
          },
          {
            courseCode: '17209',
            sectionId: 'N05',
            cohort: 'TH1',
            section: alternativeSection,
            blocks,
            teacher: 'Giảng viên B'
          }
        ]
      }
    }))
    render(<Planner selectedCourses={['17209']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByText('Đổi lớp cùng khung giờ')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /N05/ }))
    await waitFor(() =>
      expect(document.querySelector('table.result-table')?.textContent).toContain('N05.TH1')
    )
  })

  it('nhắc chọn môn khi chưa chọn môn nào', async () => {
    const runSolver = vi.fn(async () => ({ ok: false, message: 'không gọi' }))
    setApi(runSolver)
    render(<Planner selectedCourses={[]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thời khóa biểu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa chọn môn')
    expect(runSolver).not.toHaveBeenCalled()
  })
})
