import { useRef, useState } from 'react'
import TimetableGrid from './TimetableGrid'
import { ResultActions, ResultDetails } from './ResultView'
import { captureElementImage } from '../capture'
import type { Block } from '@shared/types'
import type { Solution } from '@services/solver'

export interface GroupMemberResultProps {
  name: string
  solution: Solution
  blocked: Block[]
  courseNames: Record<string, string>
  semesterName?: string
  generatedAt: string
  allowRegistration?: boolean
}

export default function GroupMemberResult({
  name,
  solution,
  blocked,
  courseNames,
  semesterName,
  generatedAt,
  allowRegistration = false
}: GroupMemberResultProps): React.JSX.Element {
  const gridRef = useRef<HTMLDivElement | null>(null)
  const [capturingImage, setCapturingImage] = useState(false)
  const [imageNotice, setImageNotice] = useState<{ ok: boolean; message: string } | null>(null)

  async function exportImage(): Promise<void> {
    const element = gridRef.current
    if (!element) {
      setImageNotice({ ok: false, message: 'Không tìm thấy vùng thời khóa biểu để xuất ảnh.' })
      return
    }
    setCapturingImage(true)
    try {
      const result = await captureElementImage(element)
      setImageNotice({
        ok: result.ok,
        message: result.ok ? `Đã lưu ảnh: ${result.path ?? ''}` : (result.message ?? '')
      })
    } catch {
      setImageNotice({ ok: false, message: 'Không xuất được ảnh thời khóa biểu.' })
    } finally {
      setCapturingImage(false)
    }
  }

  return (
    <details className="account-card">
      <summary>Thời khóa biểu của {name}</summary>
      <div className="toolbar">
        <button type="button" onClick={() => void exportImage()} disabled={capturingImage}>
          Xuất ảnh thời khóa biểu
        </button>
      </div>
      {imageNotice && (
        <p className={imageNotice.ok ? 'notice success' : 'notice error'} role="status">
          {imageNotice.message}
        </p>
      )}
      <div ref={gridRef} className="capture-area">
        <header className="export-head">
          <div>
            <h3>Thời khóa biểu tuần</h3>
            <p className="export-subtitle">
              VIMARU TKB · {name}
              {semesterName ? ` · ${semesterName}` : ''}
            </p>
          </div>
          <span className="export-date">Ngày tạo: {generatedAt}</span>
        </header>
        <TimetableGrid
          blocked={capturingImage ? [] : blocked}
          placements={solution.assignments}
          courseNames={courseNames}
          readOnly
        />
        <ResultDetails
          solution={solution}
          blocked={capturingImage ? [] : blocked}
          showGrid={false}
          courseNames={courseNames}
          title="Thông tin lớp học"
        />
        <footer className="export-foot">
          <span>Tạo bởi VIMARU TKB</span>
          <span>Thời khóa biểu chỉ mang tính gợi ý, bạn tự đăng ký trên Vimaru.</span>
        </footer>
      </div>
      <ResultActions solution={solution} allowRegistration={allowRegistration} />
    </details>
  )
}
