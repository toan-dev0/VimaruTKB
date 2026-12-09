import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  COURSE_MODAL_SELECTOR,
  loadSections,
  openCourseModal,
  parseSchedules,
  parseSections,
  type SectionsReadSession
} from '../../src/main/vimaru/sections'

const fixture = (name: string): string =>
  readFileSync(resolve(__dirname, '../fixtures', name), 'utf8')

const SECTIONS_HTML = fixture('sections.html')
const SPORT_HTML = fixture('sections-sport.html')

describe('UC-03 parse lịch', () => {
  it('parse một dòng lịch có danh sách tiết', () => {
    const blocks = parseSchedules('Thứ 5 - Tiết 6, 7, 8 - Phòng 310-A4')
    expect(blocks).toEqual([{ day: 5, periods: [6, 7, 8], room: '310-A4' }])
  })

  it('parse khoảng tiết dạng 1-3', () => {
    const blocks = parseSchedules('Thứ 2 - Tiết 1-3 - Phòng 101-A1')
    expect(blocks[0]).toEqual({ day: 2, periods: [1, 2, 3], room: '101-A1' })
  })

  it('parse khoảng ngày từ ngày đến ngày', () => {
    const blocks = parseSchedules(
      'Từ ngày 15/02/2027 đến ngày 29/05/2027 | Thứ 3 - Tiết 6, 7 - Phòng 312-A4'
    )
    expect(blocks[0]).toMatchObject({
      day: 3,
      periods: [6, 7],
      room: '312-A4',
      startDate: '2027-02-15',
      endDate: '2027-05-29'
    })
  })

  it('parse đủ hai buổi/tuần của môn thể thao (dòng tiếp nối)', () => {
    const sections = parseSections(SPORT_HTML, '27101')
    expect(sections).toHaveLength(1)
    const section = sections[0]
    const blocks = section?.blocks ?? []
    expect(blocks).toHaveLength(2)
    expect(blocks.map((b) => b.day)).toEqual([3, 5])
    expect(section?.teacher).toBe('Lê Văn C')
    expect(section?.components[0]?.blocks).toHaveLength(2)
  })

  it('không nuốt buổi thứ hai khi hai lịch nằm cùng chuỗi', () => {
    const blocks = parseSchedules('Thứ 3 - Tiết 1, 2 - Phòng Sân 1 Thứ 5 - Tiết 1, 2 - Phòng Sân 2')
    expect(blocks).toHaveLength(2)
    expect(blocks.map((b) => b.room)).toEqual(['Sân 1', 'Sân 2'])
  })
})

describe('UC-03 bundle và cohort TH1/TH2 (cấu trúc thật)', () => {
  it('gộp Lý thuyết + TH thành một bundle theo Nxx', () => {
    const sections = parseSections(SECTIONS_HTML, '17209')
    expect(sections).toHaveLength(1)
    const section = sections[0]
    expect(section?.id).toBe('N04')
    expect(section?.components.map((c) => c.name)).toEqual(['N04', 'N04.TH1', 'N04.TH2'])
    expect(section?.blocks).toHaveLength(3)
    const lt = section?.components.find((c) => c.name === 'N04')
    const th1 = section?.components.find((c) => c.name === 'N04.TH1')
    expect(lt?.blocks[0]).toMatchObject({ startDate: '2027-02-15', endDate: '2027-05-29' })
    expect(th1?.blocks[0]).toMatchObject({ startDate: '2027-04-05', endDate: '2027-05-29' })
  })

  it('nhận diện cohort TH1/TH2 là nhóm thay thế', () => {
    const section = parseSections(SECTIONS_HTML, '17209')[0]
    expect(section?.cohorts).toEqual(['TH1', 'TH2'])
    expect(section?.teacher).toBe('Nguyễn Vương Thịnh')
    expect(section?.enrolled).toBe(7)
    expect(section?.capacity).toBe(40)
  })

  it('đánh dấu thành phần đã đầy theo sĩ số', () => {
    const section = parseSections(SECTIONS_HTML, '17209')[0]
    const th2 = section?.components.find((c) => c.name === 'N04.TH2')
    expect(th2?.full).toBe(true)
    expect(section?.full).toBe(false)
  })
})

describe('UC-03 mở modal chỉ xem', () => {
  it('chỉ dùng nút xem lớp và chờ modal, không thao tác ghi', async () => {
    const scripts: string[] = []
    const waited: string[] = []
    const session: SectionsReadSession = {
      async eval<T>(expression: string) {
        scripts.push(expression)
        if (expression.includes('Lọc lớp không trùng thời gian')) return false as unknown as T
        if (expression.includes('!!document.querySelector')) return false as unknown as T
        if (expression.includes('outerHTML')) return SECTIONS_HTML as unknown as T
        return true as T
      },
      async waitFor(selector: string) {
        waited.push(selector)
      }
    }
    const sections = await loadSections(session, '17209')
    expect(sections).toHaveLength(1)
    expect(waited).toContain(COURSE_MODAL_SELECTOR)
    const script = scripts.join('\n')
    expect(script).toContain('data-action=\\"view\\"')
    expect(script).not.toMatch(/Đăng ký|Đổi lịch|Hủy/)
  })

  it('từ chối mã môn không hợp lệ', async () => {
    const session: SectionsReadSession = {
      async eval<T>() {
        return true as T
      },
      async waitFor() {}
    }
    await expect(openCourseModal(session, '"><script>')).rejects.toMatchObject({
      code: 'structure'
    })
  })

  it('mã nguồn không chứa thao tác ghi', () => {
    const source = readFileSync(resolve(__dirname, '../../src/main/vimaru/sections.ts'), 'utf8')
    expect(source).not.toMatch(/click\([^)]*(Đăng ký|Đổi lịch|Hủy đăng ký)/)
  })
})
