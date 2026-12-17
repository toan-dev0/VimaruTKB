import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountManager } from '../../src/main/accounts/manager'
import { SessionStore } from '../../src/main/automation/sessionStore'
import type { BrowserSession } from '../../src/main/automation/browserSession'
import { BlockedStore } from '../../src/main/store/blocked'
import { CurriculumCache } from '../../src/main/store/cache'
import type { SemesterCourses } from '@shared/types'

const semesters: SemesterCourses[] = [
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
      }
    ]
  }
]

const dirs: string[] = []

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

async function makeManager(dataDir: string): Promise<AccountManager> {
  const session = {
    close: vi.fn(async () => undefined),
    restoreState: vi.fn(async () => undefined)
  } as unknown as BrowserSession
  return new AccountManager({
    dataDir,
    currentSession: () => session,
    currentSessionStore: () => new SessionStore(dataDir),
    currentCache: () => new CurriculumCache(dataDir),
    currentBlockedStore: () => new BlockedStore(dataDir),
    createSession: () => session
  })
}

describe('UC-13 lưu tài khoản Học chung', () => {
  it('khôi phục tài khoản đã thêm từ metadata + cache trên đĩa', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'vimaru-accounts-'))
    dirs.push(dataDir)
    const accountDir = join(dataDir, 'accounts', 'acct-abc123')
    await mkdir(accountDir, { recursive: true })
    await writeFile(
      join(accountDir, 'account.json'),
      JSON.stringify({
        id: 'acct-abc123',
        studentId: 'SV002',
        name: 'Sinh viên B',
        regId: 'reg-2',
        coursesUrl: 'https://dktt.vimaru.edu.vn/registration/reg-2/courses'
      }),
      'utf8'
    )
    await new CurriculumCache(accountDir).save({
      regId: 'reg-2',
      coursesUrl: 'https://dktt.vimaru.edu.vn/registration/reg-2/courses',
      fetchedAt: new Date().toISOString(),
      semesters,
      sections: {}
    })

    const manager = await makeManager(dataDir)
    const result = await manager.list()

    expect(result.accounts).toHaveLength(1)
    expect(result.accounts[0]).toMatchObject({
      id: 'acct-abc123',
      studentId: 'SV002',
      name: 'Sinh viên B',
      current: false,
      regId: 'reg-2'
    })
    expect(result.accounts[0]?.semesters[0]?.courses[0]?.name).toBe('Lý thuyết đồ thị')
  })
})
