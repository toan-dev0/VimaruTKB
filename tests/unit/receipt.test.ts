import { describe, expect, it } from 'vitest'
import {
  buildReceipt,
  buildReceiptRows,
  sanitizeReceiptBlocks,
  type ReceiptAssignment
} from '../../src/main/export/receipt'
import { buildCoursesUrl } from '../../src/main/vimaru/curriculum'

const assignments: ReceiptAssignment[] = [
  {
    courseCode: '17209',
    sectionId: 'N04',
    cohort: 'TH1',
    teacher: 'Nguyễn Vương Thịnh',
    blocks: [{ day: 3, periods: [6, 7], room: '312-A4' }]
  },
  {
    courseCode: '27101',
    sectionId: 'N02',
    teacher: 'Lê Văn C',
    blocks: [
      { day: 3, periods: [1, 2], room: 'Sân 1' },
      { day: 5, periods: [1, 2], room: 'Sân 2' }
    ]
  }
]

describe('UC-10 phiếu gợi ý đăng ký', () => {
  it('dựng đủ thông tin môn, mã lớp, lịch, phòng, GV', () => {
    const rows = buildReceiptRows(assignments, { '17209': 'Lý thuyết đồ thị' })
    expect(rows[0]).toEqual([
      'Mã môn học',
      'Tên môn học',
      'Mã lớp',
      'Thứ',
      'Tiết',
      'Phòng',
      'Giảng viên'
    ])
    expect(rows[1]).toEqual([
      '17209',
      'Lý thuyết đồ thị',
      'N04.TH1',
      'Thứ 3',
      '6, 7',
      '312-A4',
      'Nguyễn Vương Thịnh'
    ])
    // Môn thể thao có 2 buổi => 2 dòng
    expect(rows.filter((row) => row[0] === '27101')).toHaveLength(2)
  })

  it('xuất CSV có BOM, header và escape dấu phẩy/ngoặc kép', () => {
    const csv = buildReceipt(assignments, 'csv', { '17209': 'Môn "A", đặc biệt' })
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('Mã môn học,Tên môn học,Mã lớp')
    expect(csv).toContain('"Môn ""A"", đặc biệt"')
  })

  it('xuất text tab-separated', () => {
    const text = buildReceipt(assignments, 'text')
    expect(text.split('\n')[0]).toBe(
      'Mã môn học\tTên môn học\tMã lớp\tThứ\tTiết\tPhòng\tGiảng viên'
    )
  })

  it('mở đúng URL courses theo regId hiện tại', () => {
    expect(buildCoursesUrl('68b16c223e245d91c546adf2')).toBe(
      'https://dktt.vimaru.edu.vn/registration/68b16c223e245d91c546adf2/courses'
    )
  })

  it('chuẩn hoá block phiếu và giữ phòng', () => {
    const blocks = sanitizeReceiptBlocks([
      { day: 2, periods: [1, 1, 2], room: '<A1>' },
      { day: 9, periods: [1] },
      'rác'
    ])
    expect(blocks).toEqual([{ day: 2, periods: [1, 2], room: 'A1' }])
  })
})
