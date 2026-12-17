import { AutomationError } from '../automation/errors'
import type { BrowserSession } from '../automation/browserSession'
import type { SessionStore } from '../automation/sessionStore'
import type { Section } from '@shared/types'
import type { CurriculumCache } from '../store/cache'
import { closeCourseModal, loadSections } from './sections'

export type SectionsBrowser = Pick<BrowserSession, 'goto' | 'waitFor' | 'restoreState' | 'eval'>
export type SectionsStore = Pick<SessionStore, 'load'>

const SAFE_CODE = /^[A-Za-z0-9._-]{2,20}$/

export class SectionsService {
  constructor(
    private readonly cache: CurriculumCache,
    private readonly session: SectionsBrowser,
    private readonly sessions: SectionsStore
  ) {}

  /**
   * Đọc danh sách lớp cho các môn cần xếp lịch (chỉ đọc), ưu tiên cache.
   * Môn lỗi modal bị bỏ qua kèm danh sách rỗng thay vì làm hỏng cả lượt.
   */
  async loadForCourses(
    codes: string[],
    shouldStop?: () => boolean
  ): Promise<Record<string, Section[]>> {
    const valid = codes.filter((code) => SAFE_CODE.test(code))
    const current = await this.cache.load()
    if (!current) {
      throw new AutomationError(
        'structure',
        'Chưa có dữ liệu học kỳ. Vui lòng tải dữ liệu học kỳ trước khi tạo thời khóa biểu.'
      )
    }

    const missing = valid.filter(
      (code) => !current.sections[code] || current.sections[code].length === 0
    )
    if (missing.length > 0) {
      const state = await this.sessions.load()
      if (!state) {
        throw new AutomationError(
          'session',
          'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để đọc danh sách lớp.'
        )
      }
      await this.session.restoreState(state)
      await this.session.goto(current.coursesUrl)
      await this.session.waitFor('table')

      const loaded: Record<string, Section[]> = {}
      for (const code of missing) {
        if (shouldStop?.()) break
        try {
          loaded[code] = await loadSections(this.session, code)
        } catch {
          // Không cache kết quả lỗi để lần sau còn thử lại.
        } finally {
          await closeCourseModal(this.session)
        }
      }
      await this.cache.setSectionsMany(current.regId, loaded)
    }

    const latest = (await this.cache.load()) ?? current
    const result: Record<string, Section[]> = {}
    for (const code of valid) result[code] = latest.sections[code] ?? []
    return result
  }
}
