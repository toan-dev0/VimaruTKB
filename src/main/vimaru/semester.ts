import type { BrowserSession } from '../automation/browserSession'
import { AutomationError } from '../automation/errors'
import type { SessionStore } from '../automation/sessionStore'
import type { SemesterCache } from '@shared/types'
import type { SemesterView } from '@shared/ipc'
import { filterSemestersForCurrent } from '@shared/semesters'
import { CurriculumCache, isStale } from '../store/cache'
import { loadCurriculum } from './curriculum'

export type SemesterSession = Pick<BrowserSession, 'restoreState' | 'readPage'>
export type SemesterSessionStore = Pick<SessionStore, 'load'>

export class SemesterService {
  constructor(
    private readonly cache: CurriculumCache,
    private readonly session: SemesterSession,
    private readonly sessions: SemesterSessionStore
  ) {}

  async getCached(): Promise<SemesterView> {
    const cache = await this.cache.load()
    if (!cache) return { cache: null, stale: false }
    return {
      cache: { ...cache, semesters: filterSemestersForCurrent(cache.semesters) },
      stale: isStale(cache)
    }
  }

  async refresh(): Promise<SemesterView> {
    const state = await this.sessions.load()
    if (!state) {
      throw new AutomationError(
        'session',
        'Chưa đăng nhập Vimaru. Vui lòng đăng nhập lại để tải dữ liệu.'
      )
    }
    await this.session.restoreState(state)

    const { regId, coursesUrl, curriculum } = await loadCurriculum(this.session)
    const previous = await this.cache.loadByRegId(regId)
    const cache: SemesterCache = {
      regId,
      coursesUrl,
      fetchedAt: new Date().toISOString(),
      semesters: filterSemestersForCurrent(curriculum.semesters),
      sections: previous?.sections ?? {}
    }
    await this.cache.save(cache)
    return { cache, stale: false }
  }
}
