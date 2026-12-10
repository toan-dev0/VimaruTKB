import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildCoursesUrl,
  extractRegId,
  loadCurriculum,
  parseCurriculum,
  type CurriculumReadSession
} from '../../src/main/vimaru/curriculum'

const fixture = (name: string): string =>
  readFileSync(resolve(__dirname, '../fixtures', name), 'utf8')

const COURSES_HTML = fixture('curriculum.html')
const CLOSED_HTML = fixture('curriculum-closed.html')
const HOME_HTML =
  '<html><body><a href="/registration/987654/courses">Đăng ký học phần</a></body></html>'

describe('UC-02 regId động', () => {
  it('lấy đúng regId hiện tại từ link đăng ký', () => {
    expect(extractRegId(COURSES_HTML)).toBe('987654')
  })

  it('regId đổi theo trang, không dùng hằng số', () => {
    const other = COURSES_HTML.replace('987654', '456789')
    expect(extractRegId(other)).toBe('456789')

    const source = readFileSync(resolve(__dirname, '../../src/main/vimaru/curriculum.ts'), 'utf8')
    expect(source).not.toMatch(/registration\/\d{3,}/)
  })

  it('dựng URL courses đúng từ regId', () => {
    expect(buildCoursesUrl('123')).toBe('https://dktt.vimaru.edu.vn/registration/123/courses')
  })
})

describe('UC-02 parse chương trình', () => {
  it('parse đúng danh sách môn theo học kỳ từ mẫu HTML', () => {
    const result = parseCurriculum(COURSES_HTML)
    expect(result.registrationOpen).toBe(true)
    expect(result.semesters).toHaveLength(2)
    expect(result.semesters[0]?.name).toBe('HỌC KỲ 1')
    expect(result.semesters[0]?.courses.map((c) => c.code)).toEqual(['MAR101', 'PHY102', 'ENG103'])
    expect(result.semesters[1]?.courses[0]?.code).toBe('SPT201')
  })

  it('nhận diện trạng thái Đã đạt / Không đủ điều kiện / trống', () => {
    const courses = parseCurriculum(COURSES_HTML).semesters[0]?.courses ?? []
    expect(courses[0]?.status).toBe('passed')
    expect(courses[0]?.credits).toBe(3)
    expect(courses[1]?.status).toBe('notEligible')
    expect(courses[2]?.status).toBe('open')
  })

  it('báo chưa mở đợt khi không có link đăng ký', () => {
    const result = parseCurriculum(CLOSED_HTML)
    expect(result.registrationOpen).toBe(false)
    expect(result.semesters).toHaveLength(0)
  })

  it('loadCurriculum đọc link rồi tải trang courses', async () => {
    const visited: string[] = []
    const session: CurriculumReadSession = {
      async readPage(url: string) {
        visited.push(url)
        return url.includes('/registration/') ? COURSES_HTML : HOME_HTML
      }
    }
    const loaded = await loadCurriculum(session)
    expect(loaded.regId).toBe('987654')
    expect(loaded.coursesUrl).toBe('https://dktt.vimaru.edu.vn/registration/987654/courses')
    expect(visited[0]).toBe('https://dktt.vimaru.edu.vn/')
    expect(visited[1]).toBe(loaded.coursesUrl)
    expect(loaded.curriculum.semesters).toHaveLength(2)
  })

  it('loadCurriculum báo lỗi cấu trúc khi chưa mở đợt', async () => {
    const session: CurriculumReadSession = {
      async readPage() {
        return CLOSED_HTML
      }
    }
    await expect(loadCurriculum(session)).rejects.toMatchObject({ code: 'structure' })
  })
})

const KINDS_HTML = fixture('curriculum-kinds.html')

describe('UC-04 phân loại học phần bắt buộc / tự chọn', () => {
  it('nhận diện tự chọn theo màu tên học phần của Vimaru', () => {
    const courses = parseCurriculum(KINDS_HTML).semesters[0]?.courses ?? []
    const byCode = new Map(courses.map((course) => [course.code, course]))
    expect(byCode.get('17209')?.kind).toBe('required')
    expect(byCode.get('25105')?.kind).toBe('required')
    expect(byCode.get('17414')?.kind).toBe('elective')
    expect(byCode.get('27101')?.kind).toBe('elective')
  })

  it('mặc định coi học phần không có dấu hiệu là bắt buộc', () => {
    const courses = parseCurriculum(COURSES_HTML).semesters.flatMap((semester) => semester.courses)
    expect(
      courses.filter((course) => course.code !== 'SPT201').every((c) => c.kind === 'required')
    ).toBe(true)
    expect(courses.find((course) => course.code === 'SPT201')?.kind).toBe('elective')
  })
})

const REAL_HTML = fixture('curriculum-real.html')

describe('UC-02 cấu trúc thật đã làm sạch', () => {
  it('parse mã môn ở cột # và nhóm Học kỳ nằm trong bảng', () => {
    const result = parseCurriculum(REAL_HTML)
    expect(result.semesters.map((s) => s.name)).toEqual(['HỌC KỲ 4', 'HỌC KỲ 8'])
    expect(result.semesters[0]?.courses.map((c) => c.code)).toEqual(['17209', '25105'])
    expect(result.semesters[0]?.courses[1]?.status).toBe('passed')
    expect(result.semesters[1]?.courses[0]?.status).toBe('notEligible')
  })

  it('bỏ qua bảng Kết quả đăng ký (không có cột trạng thái)', () => {
    const codes = parseCurriculum(REAL_HTML).semesters.flatMap((s) => s.courses.map((c) => c.code))
    expect(codes).not.toContain('99999')
  })

  it('lấy regId dạng hex thật (không chỉ số)', () => {
    expect(extractRegId(REAL_HTML)).toBe('abc123')
  })
})

const LOGIN_HTML =
  '<html><body><input id="name" /><input id="password" type="password" /></body></html>'

describe('T-07 phát hiện phiên hết hạn', () => {
  it('trang chủ trả form đăng nhập -> lỗi session', async () => {
    const session: CurriculumReadSession = {
      async readPage() {
        return LOGIN_HTML
      }
    }
    await expect(loadCurriculum(session)).rejects.toMatchObject({ code: 'session' })
  })

  it('trang courses trả form đăng nhập -> lỗi session', async () => {
    const session: CurriculumReadSession = {
      async readPage(url: string) {
        return url.includes('/registration/') ? LOGIN_HTML : HOME_HTML
      }
    }
    await expect(loadCurriculum(session)).rejects.toMatchObject({ code: 'session' })
  })
})
