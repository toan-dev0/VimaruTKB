/// <reference lib="dom" />
import { afterEach, describe, expect, it } from 'vitest'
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

class DomSession {
  async eval<T>(expression: string): Promise<T> {
    return new Function(`return (${expression})`)() as T
  }
}

const bundled: RegisterTarget = {
  courseCode: '17209',
  courseName: 'Lý thuyết đồ thị',
  sectionId: 'N04',
  cohort: 'TH1',
  components: [{ sectionId: 'N04' }, { sectionId: 'N04.TH1', cohort: 'TH1' }]
}

afterEach(() => {
  document.body.innerHTML = ''
})

function mountCoursePage(onClick: (id: string) => void): void {
  document.body.innerHTML = `
    <table><tbody>
      <tr><td>17209</td><td><a id="open-course">Lý thuyết đồ thị</a></td></tr>
    </tbody></table>
    <div id="modal-host"></div>
  `
  document.getElementById('open-course')?.addEventListener('click', () => {
    const modal = document.createElement('div')
    modal.className = 'modal fade show d-block'
    modal.innerHTML = `
      <button class="blazored-modal-close" type="button">x</button>
      <table><tbody>
        <tr><td>17209 (N04)</td><td><button id="lt" type="button">Đăng ký</button></td></tr>
        <tr><td>17209 (N04.TH1)</td><td><button id="th" type="button">Đăng ký</button></td></tr>
      </tbody></table>
    `
    document.body.appendChild(modal)
    modal.querySelector('#lt')?.addEventListener('click', () => onClick('N04'))
    modal.querySelector('#th')?.addEventListener('click', () => onClick('N04.TH1'))
  })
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

  it('DOM thật: mở đúng môn và chỉ click nút Đăng ký của lớp TH', async () => {
    const clicked: string[] = []
    mountCoursePage((id) => clicked.push(id))
    const results = await new RegistrationService(
      new DomSession() as unknown as BrowserSession
    ).run([bundled])

    expect(results.filter((item) => item.ok)).toHaveLength(1)
    expect(clicked).toEqual(['N04.TH1'])
  })
})
