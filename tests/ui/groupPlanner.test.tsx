import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GroupPlanner from '@renderer/screens/GroupPlanner'
import type { AppApi, AccountInfo, JointSolvePayload, JointSolveResponse } from '@shared/ipc'
import type { Section, SemesterCourses } from '@shared/types'
import type { SectionChoice, Solution } from '@services/solver'

const semester: SemesterCourses = {
  name: 'HỌC KỲ 4',
  courses: [
    {
      code: 'A1',
      name: 'Môn A',
      credits: 3,
      status: 'open',
      semester: 'HỌC KỲ 4',
      kind: 'required'
    },
    {
      code: 'SP1',
      name: 'Kỹ thuật bơi lội',
      credits: 1,
      status: 'open',
      semester: 'HỌC KỲ 4',
      kind: 'elective'
    },
    {
      code: 'P1',
      name: 'Môn đã đạt',
      credits: 2,
      status: 'passed',
      semester: 'HỌC KỲ 4',
      kind: 'required'
    }
  ]
}
const semesterB: SemesterCourses = {
  name: 'HỌC KỲ 4',
  courses: [
    {
      code: 'B1',
      name: 'Môn B',
      credits: 3,
      status: 'open',
      semester: 'HỌC KỲ 4',
      kind: 'required'
    }
  ]
}
const accountA: AccountInfo = {
  id: 'current',
  studentId: 'SV1',
  name: 'Sinh viên A',
  current: true,
  regId: 'r1',
  semesters: [semester]
}
const accountB: AccountInfo = {
  id: 'acct-b',
  studentId: 'SV2',
  name: 'Sinh viên B',
  current: false,
  regId: 'r2',
  semesters: [semesterB]
}
const sharedAccountB: AccountInfo = { ...accountB, semesters: [semester] }

const blocks = [{ day: 2, periods: [1, 2], room: 'P1' }]
const sectionA: Section = {
  id: 'N01',
  courseCode: 'A1',
  name: 'N01',
  cohorts: [],
  blocks,
  components: [{ name: 'N01', blocks, full: false }],
  teacher: 'GV A',
  full: false
}
const solutionA: Solution = {
  assignments: [{ courseCode: 'A1', sectionId: 'N01', section: sectionA, blocks }],
  score: 1,
  signature: 'A1:N01'
}
const solutionB: Solution = {
  assignments: [
    { courseCode: 'B1', sectionId: 'N01', section: { ...sectionA, courseCode: 'B1' }, blocks }
  ],
  score: 1,
  signature: 'B1:N01'
}
const plan: JointSolveResponse = {
  ok: true,
  plan: {
    users: [
      { id: 'current', name: 'Sinh viên A', solution: solutionA },
      { id: 'acct-b', name: 'Sinh viên B', solution: solutionB }
    ],
    shared: [
      {
        courseCode: 'A1',
        sectionId: 'N01',
        userIds: ['current', 'acct-b'],
        userNames: ['Sinh viên A', 'Sinh viên B'],
        all: true,
        blocks,
        courseName: 'Môn A'
      }
    ],
    score: 1002,
    fullSharedCourses: 1,
    coAttendance: 2
  }
}

const sharedSolution: Solution = {
  assignments: [{ courseCode: 'A1', sectionId: 'N01', section: sectionA, blocks }],
  score: 1,
  signature: 'A1:N01'
}
const sharedPlan: JointSolveResponse = {
  ok: true,
  plan: {
    users: [
      { id: 'current', name: 'Sinh viên A', solution: sharedSolution },
      {
        id: 'acct-b',
        name: 'Sinh viên B',
        solution: {
          ...sharedSolution,
          assignments: sharedSolution.assignments.map((assignment) => ({ ...assignment }))
        }
      }
    ],
    shared: [
      {
        courseCode: 'A1',
        sectionId: 'N01',
        userIds: ['current', 'acct-b'],
        userNames: ['Sinh viên A', 'Sinh viên B'],
        all: true,
        blocks,
        courseName: 'Môn A'
      }
    ],
    score: 1002,
    fullSharedCourses: 1,
    coAttendance: 2
  }
}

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
    listAccounts: vi.fn(async () => ({ accounts: [accountA, accountB] })),
    addAccount: vi.fn(async () => ({ ok: false, message: 'không thêm' })),
    removeAccount: vi.fn(async () => true),
    ensureAccount: vi.fn(async (id: string) => ({
      ok: true,
      account: id === 'current' ? accountA : accountB
    })),
    getAccountBlocked: vi.fn(async () => []),
    saveAccountBlocked: vi.fn(async () => true),
    solveJoint: vi.fn(async () => plan),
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

describe('UC-13 màn hình học chung', () => {
  afterEach(() => {
    delete (window as unknown as { api?: AppApi }).api
  })

  it('hiển thị tài khoản, mặc định chọn môn và gọi xếp lịch chung', async () => {
    const solveJoint = vi.fn(async (_payload: JointSolvePayload) => plan)
    setApi({ solveJoint })
    render(<GroupPlanner />)

    expect(await screen.findByText('Sinh viên A')).toBeInTheDocument()
    await waitFor(() =>
      expect(document.querySelector('input[aria-label="Sinh viên A: chọn Môn A"]')).toBeChecked()
    )

    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await waitFor(() => expect(solveJoint).toHaveBeenCalled())
    const payload = solveJoint.mock.calls[0]?.[0]
    expect(payload?.users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ accountId: 'current', courses: ['A1'] }),
        expect.objectContaining({ accountId: 'acct-b', courses: ['B1'] })
      ])
    )
    expect(await screen.findByText('Kết quả xếp lịch nhóm')).toBeInTheDocument()
    expect(screen.getAllByText(/Môn A/).length).toBeGreaterThan(0)
  })

  it('lưu ô bận riêng theo tài khoản', async () => {
    const saveAccountBlocked = vi.fn(async () => true)
    setApi({ saveAccountBlocked })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')

    const card = screen.getByText('Sinh viên A').closest('details') as HTMLElement
    fireEvent.click(card.querySelector('button[aria-label="Thứ 3 tiết 4"]') as HTMLElement)
    await waitFor(() =>
      expect(saveAccountBlocked).toHaveBeenCalledWith({
        accountId: 'current',
        cells: [{ day: 3, periods: [4] }]
      })
    )
  })

  it('thêm tài khoản mới và đưa vào danh sách', async () => {
    const added: AccountInfo = {
      id: 'acct-c',
      studentId: 'SV3',
      name: 'Sinh viên C',
      current: false,
      regId: 'r3',
      semesters: [semesterB]
    }
    const addAccount = vi.fn(async () => ({ ok: true, account: added }))
    setApi({ listAccounts: vi.fn(async () => ({ accounts: [accountA] })), addAccount })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')

    fireEvent.change(screen.getByLabelText(/Tài khoản Vimaru/), { target: { value: 'SV3' } })
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Thêm tài khoản' }))
    await waitFor(() =>
      expect(addAccount).toHaveBeenCalledWith({ studentId: 'SV3', password: 'secret' })
    )
    expect(await screen.findByText('Sinh viên C')).toBeInTheDocument()
  })

  it('gửi giáo viên mong muốn/không mong muốn của từng tài khoản', async () => {
    const solveJoint = vi.fn(async (_payload: JointSolvePayload) => plan)
    setApi({
      solveJoint,
      getAccountTeacherOptions: vi.fn(async () => ({
        ok: true,
        options: { A1: ['GV A', 'GV B'] }
      }))
    })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')

    const card = screen.getByText('Sinh viên A').closest('details') as HTMLElement
    fireEvent.click(within(card).getByText('Chọn giảng viên (không bắt buộc)'))
    fireEvent.click(await within(card).findByRole('button', { name: /GV A/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))

    await waitFor(() =>
      expect(solveJoint).toHaveBeenLastCalledWith({
        users: expect.arrayContaining([
          expect.objectContaining({
            accountId: 'current',
            teacherPreferences: { A1: { prefer: ['GV A'], avoid: [] } }
          })
        ])
      })
    )
  })

  it('đổi lớp cùng khung giờ cho từng thành viên', async () => {
    const choice: SectionChoice = {
      courseCode: 'A1',
      sectionId: 'N02',
      blocks,
      section: { ...sectionA, id: 'N02', teacher: 'GV B' }
    }
    const getSectionAlternatives = vi.fn(async () => ({
      ok: true,
      options: {
        A1: [choice, { courseCode: 'A1', sectionId: 'N01', blocks, section: sectionA }]
      }
    }))
    setApi({ solveJoint: vi.fn(async () => plan), getSectionAlternatives })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await screen.findByText('Kết quả xếp lịch nhóm')

    const member = screen.getByText('Thời khóa biểu của Sinh viên A').closest('details')
    expect(member).not.toBeNull()
    const card = member as HTMLElement
    await waitFor(() =>
      expect(getSectionAlternatives).toHaveBeenCalledWith(
        expect.objectContaining({ courses: ['A1'] })
      )
    )
    fireEvent.click(await within(card).findByRole('button', { name: /N02/ }))
    await waitFor(() =>
      expect(within(card).getByRole('button', { name: /N02/ })).toHaveAttribute(
        'aria-pressed',
        'true'
      )
    )
  })

  it('hiển thị thời khóa biểu ngay trong thẻ tài khoản sau khi xếp lịch', async () => {
    const openRegistration = vi.fn(async () => ({ ok: true }))
    setApi({ solveJoint: vi.fn(async () => plan), openRegistration })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await screen.findByText('Kết quả xếp lịch nhóm')

    expect(screen.queryByText('Chọn thời gian bận của Sinh viên A')).not.toBeInTheDocument()
    const card = screen.getByText('Sinh viên A').closest('details') as HTMLElement
    expect(within(card).getByText('Thời khóa biểu của Sinh viên A')).toBeInTheDocument()
    fireEvent.click(within(card).getByRole('button', { name: 'Mở trang đăng ký Vimaru' }))
    await waitFor(() => expect(openRegistration).toHaveBeenCalledWith('current'))
  })

  it('vẫn sửa được ô bận sau khi xếp lịch', async () => {
    const saveAccountBlocked = vi.fn(async () => true)
    setApi({ solveJoint: vi.fn(async () => plan), saveAccountBlocked })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await screen.findByText('Kết quả xếp lịch nhóm')

    const card = screen.getByText('Sinh viên A').closest('details') as HTMLElement
    fireEvent.click(within(card).getByRole('button', { name: 'Ô bận' }))
    expect(within(card).getByText('Chọn thời gian bận của Sinh viên A')).toBeInTheDocument()
    const grid = card.querySelector('.busy-panel') as HTMLElement
    fireEvent.click(grid.querySelector('button[aria-label="Thứ 3 tiết 4"]') as HTMLElement)
    await waitFor(() =>
      expect(saveAccountBlocked).toHaveBeenCalledWith({
        accountId: 'current',
        cells: [{ day: 3, periods: [4] }]
      })
    )
  })

  it('khôi phục kết quả xếp lịch nhóm sau khi mở lại', async () => {
    setApi({ solveJoint: vi.fn(async () => plan) })
    const first = render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await screen.findByText('Kết quả xếp lịch nhóm')
    first.unmount()

    render(<GroupPlanner />)
    expect(await screen.findByText('Kết quả xếp lịch nhóm')).toBeInTheDocument()
  })

  it('gộp chọn giảng viên cho môn học chung của nhóm', async () => {
    const solveJoint = vi.fn(async (_payload: JointSolvePayload) => plan)
    setApi({
      listAccounts: vi.fn(async () => ({ accounts: [accountA, sharedAccountB] })),
      ensureAccount: vi.fn(async (id: string) => ({
        ok: true,
        account: id === 'current' ? accountA : sharedAccountB
      })),
      solveJoint,
      getAccountTeacherOptions: vi.fn(async () => ({
        ok: true,
        options: { A1: ['GV A', 'GV B'] }
      }))
    })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')

    expect(await screen.findByText('Giảng viên chung')).toBeInTheDocument()
    const group = screen.getByText('Giảng viên chung').closest('section') as HTMLElement
    fireEvent.click(within(group).getByText('Chọn giảng viên (không bắt buộc)'))
    fireEvent.click(await within(group).findByRole('button', { name: /GV A/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))

    await waitFor(() => expect(solveJoint).toHaveBeenCalled())
    const payload = solveJoint.mock.calls[0]?.[0]
    expect(payload?.users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accountId: 'current',
          teacherPreferences: { A1: { prefer: ['GV A'], avoid: [] } }
        }),
        expect.objectContaining({
          accountId: 'acct-b',
          teacherPreferences: { A1: { prefer: ['GV A'], avoid: [] } }
        })
      ])
    )
  })

  it('đổi lớp cùng khung giờ đồng bộ cho các bạn học chung', async () => {
    const choice: SectionChoice = {
      courseCode: 'A1',
      sectionId: 'N02',
      blocks,
      section: { ...sectionA, id: 'N02', teacher: 'GV B' }
    }
    const getSectionAlternatives = vi.fn(async () => ({
      ok: true,
      options: {
        A1: [choice, { courseCode: 'A1', sectionId: 'N01', blocks, section: sectionA }]
      }
    }))
    setApi({
      listAccounts: vi.fn(async () => ({ accounts: [accountA, sharedAccountB] })),
      ensureAccount: vi.fn(async (id: string) => ({
        ok: true,
        account: id === 'current' ? accountA : sharedAccountB
      })),
      solveJoint: vi.fn(async () => sharedPlan),
      getSectionAlternatives
    })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await screen.findByText('Kết quả xếp lịch nhóm')

    const member = screen.getByText('Thời khóa biểu của Sinh viên A').closest('details')
    expect(member).not.toBeNull()
    const card = member as HTMLElement
    fireEvent.click(await within(card).findByRole('button', { name: /N02/ }))

    const summary = screen.getByText('Kết quả xếp lịch nhóm').closest('section') as HTMLElement
    await waitFor(() => expect(within(summary).getByText(/N02/)).toBeInTheDocument())
  })

  it('xuất ảnh và phiếu cho từng thành viên', async () => {
    const exportImage = vi.fn(async () => ({ ok: true, path: '/tmp/a.png' }))
    const exportReceipt = vi.fn(async () => ({ ok: true, path: '/tmp/a.csv' }))
    setApi({ solveJoint: vi.fn(async () => plan), exportImage, exportReceipt })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    await screen.findByText('Kết quả xếp lịch nhóm')

    const member = screen.getByText('Thời khóa biểu của Sinh viên A').closest('details')
    expect(member).not.toBeNull()
    const card = member as HTMLElement

    fireEvent.click(within(card).getByRole('button', { name: 'Xuất ảnh thời khóa biểu' }))
    await waitFor(() => expect(exportImage).toHaveBeenCalled())
    expect(await within(card).findByRole('status')).toHaveTextContent('/tmp/a.png')

    fireEvent.click(within(card).getByRole('button', { name: 'Xuất phiếu Excel (CSV)' }))
    await waitFor(() =>
      expect(exportReceipt).toHaveBeenCalledWith(expect.objectContaining({ format: 'csv' }))
    )
  })

  it('báo lỗi khi không xếp được lịch chung', async () => {
    setApi({
      solveJoint: vi.fn(async () => ({ ok: false, message: 'Sinh viên B: không có lớp hợp lệ.' }))
    })
    render(<GroupPlanner />)
    await screen.findByText('Sinh viên A')
    fireEvent.click(screen.getByRole('button', { name: 'Xếp lịch cho nhóm' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sinh viên B')
  })
})
