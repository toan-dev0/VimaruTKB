import { describe, expect, it } from 'vitest'
import type { BrowserSession } from '../../src/main/automation/browserSession'
import { RegistrationService } from '../../src/main/vimaru/registration'
import type { RegisterTarget } from '@shared/ipc'

class FakeSession {
  calls: string[] = []

  async eval<T>(expression: string): Promise<T> {
    this.calls.push(expression)
    if (expression.includes('swal2-popup')) return '' as T
    if (expression.includes("return 'clicked'")) return 'clicked' as T
    return true as T
  }
}

const bundled: RegisterTarget = {
  courseCode: '17209',
  courseName: 'Lý thuyết đồ thị',
  sectionId: 'N04',
  cohort: 'TH1',
  components: [{ sectionId: 'N04' }, { sectionId: 'N04.TH1', cohort: 'TH1' }]
}

describe('tự động đăng ký lớp có TH', () => {
  it('chỉ bấm Đăng ký ở lớp TH, không bấm lớp lý thuyết', async () => {
    const session = new FakeSession()
    const results = await new RegistrationService(session as unknown as BrowserSession).run([
      bundled
    ])

    expect(results.filter((item) => item.ok)).toHaveLength(1)
    expect(session.calls.some((call) => call.includes('const id="N04.TH1"'))).toBe(true)
    expect(session.calls.some((call) => call.includes('const id="N04";'))).toBe(false)
  })

  it('lớp không có TH thì bấm lớp chính', async () => {
    const session = new FakeSession()
    const results = await new RegistrationService(session as unknown as BrowserSession).run([
      { ...bundled, cohort: undefined, components: [{ sectionId: 'N04' }] }
    ])

    expect(results.filter((item) => item.ok)).toHaveLength(1)
    expect(session.calls.some((call) => call.includes('const id="N04";'))).toBe(true)
  })
})
