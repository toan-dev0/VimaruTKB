import type { RegisterCourseResult, RegisterTarget } from '@shared/ipc'
import type { BrowserSession } from '../automation/browserSession'

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Tự bấm "Đăng ký" trên trang courses. Chỉ thao tác trên đúng hàng lớp đã chọn,
 * không bấm "Đổi lịch"/"Hủy" và không đoán lớp khác.
 */
export class RegistrationService {
  constructor(private readonly session: BrowserSession) {}

  async run(targets: RegisterTarget[]): Promise<RegisterCourseResult[]> {
    const results: RegisterCourseResult[] = []
    await this.waitFor('!!document.querySelector("table tbody tr")', 10000)
    for (const target of targets) {
      // Vimaru: lớp có TH chỉ cần bấm Đăng ký ở lớp TH, LT tự đăng ký kèm.
      const allComponents =
        target.components.length > 0
          ? target.components
          : [{ sectionId: target.sectionId, cohort: target.cohort }]
      const practical = target.cohort
        ? allComponents.filter((component) => component.cohort === target.cohort)
        : []
      const components =
        practical.length > 0
          ? practical
          : allComponents.filter((component) => !component.cohort).slice(0, 1)
      if (components.length === 0) {
        components.push({ sectionId: target.sectionId, cohort: target.cohort })
      }
      let opened: boolean
      try {
        await this.closeModal()
        await sleep(300)
        opened = await this.openCourseModal(target)
      } catch {
        opened = false
      }
      if (!opened) {
        results.push({
          courseCode: target.courseCode,
          sectionId: target.sectionId,
          ok: false,
          message: 'Không mở được chi tiết lớp trên trang đăng ký.'
        })
        continue
      }

      const seen = new Set<string>()
      for (const component of components) {
        if (seen.has(component.sectionId)) continue
        seen.add(component.sectionId)
        const result = await this.clickComponent(component.sectionId)
        results.push({
          courseCode: target.courseCode,
          sectionId: component.sectionId,
          ok: result.ok,
          message: result.message
        })
        if (result.ok) await sleep(700)
      }
      await this.closeModal().catch(() => undefined)
    }
    return results
  }

  private async openCourseModal(target: RegisterTarget): Promise<boolean> {
    const opened = await this.session.eval<boolean>(
      `(function(){
        const code=${JSON.stringify(target.courseCode)};
        const name=${JSON.stringify(target.courseName ?? '')};
        const rows=[...document.querySelectorAll('table tbody tr')];
        const row=rows.find(function(r){const t=(r.textContent||'');return t.includes(code)&&(!name||t.includes(name));});
        if(!row) return false;
        const link=row.querySelector('a');
        if(!link) return false;
        link.click();
        return true;
      })()`
    )
    if (!opened) return false
    return this.waitFor('!!document.querySelector(".modal.show, .modal.d-block")', 6000)
  }

  private async clickComponent(sectionId: string): Promise<{ ok: boolean; message?: string }> {
    const status = await this.session.eval<string>(
      `(function(){
        const modal=document.querySelector('.modal.show, .modal.d-block');
        if(!modal) return 'no-modal';
        const id=${JSON.stringify(sectionId)};
        const rows=[...modal.querySelectorAll('tbody tr')];
        const row=rows.find(function(r){return (r.textContent||'').includes('('+id+')');});
        if(!row) return 'no-row';
        const buttons=[...row.querySelectorAll('button')];
        const register=buttons.find(function(b){return /đăng ký/i.test(b.textContent||'');});
        if(!register) return 'no-button';
        if(register.disabled) return 'disabled';
        register.click();
        return 'clicked';
      })()`
    )
    if (status === 'no-modal') return { ok: false, message: 'Không thấy hộp thoại lớp học phần.' }
    if (status === 'no-row') {
      return { ok: false, message: `Không tìm thấy lớp ${sectionId} trong hộp thoại.` }
    }
    if (status === 'no-button') {
      return {
        ok: false,
        message: `Lớp ${sectionId} không có nút Đăng ký (có thể đã đăng ký hoặc đã đổi lịch).`
      }
    }
    if (status === 'disabled') {
      return {
        ok: false,
        message: `Lớp ${sectionId} đang bị khoá Đăng ký (hết chỗ/trùng lịch/không đủ điều kiện).`
      }
    }

    await sleep(500)
    await this.confirmIfNeeded()
    const error = await this.readError()
    return error ? { ok: false, message: error } : { ok: true, message: 'Đã bấm Đăng ký.' }
  }

  private async confirmIfNeeded(): Promise<void> {
    try {
      await this.session.eval(
        `(function(){
          const buttons=[...document.querySelectorAll('.modal.show button, .modal.d-block button, .swal2-popup button')];
          const confirm=buttons.find(function(b){
            const t=(b.textContent||'').trim().toLowerCase();
            if(b.disabled) return false;
            if(t==='đồng ý'||t==='xác nhận'||t==='ok'||t==='có') return true;
            return t==='đăng ký' && !b.closest('tbody');
          });
          if(confirm){confirm.click();return true;}
          return false;
        })()`
      )
    } catch {
      // Không có hộp thoại xác nhận.
    }
  }

  private async readError(): Promise<string | null> {
    try {
      const text = await this.session.eval<string>(
        `(function(){
          const roots=[...document.querySelectorAll('.swal2-popup, .toast.show, .alert-danger, .alert-warning')];
          const lines=roots.map(function(r){return r.innerText||'';}).join('\\n').split('\\n').map(function(s){return s.trim();}).filter(Boolean);
          const bad=lines.find(function(s){return /không thể|hết chỗ|không đủ điều kiện|trùng lịch/i.test(s);});
          return bad||'';
        })()`
      )
      return text || null
    } catch {
      return null
    }
  }

  private async closeModal(): Promise<void> {
    try {
      await this.session.eval(
        `(function(){
          const close=document.querySelector('.modal.show .blazored-modal-close, .modal.show [data-dismiss="modal"]');
          if(close) close.click();
          return true;
        })()`
      )
    } catch {
      // Không có modal.
    }
  }

  private async waitFor(expression: string, timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      try {
        if ((await this.session.eval<boolean>(expression)) === true) return true
      } catch {
        // Trang đang cập nhật.
      }
      await sleep(250)
    }
    return false
  }
}
