import { useEffect, useState } from 'react'
import TimetableGrid from '../components/TimetableGrid'
import type { Block } from '@shared/types'

export interface PlannerProps {
  selectedCourses?: string[]
}

export default function Planner({ selectedCourses = [] }: PlannerProps): React.JSX.Element {
  const [blocked, setBlocked] = useState<Block[]>([])

  useEffect(() => {
    let alive = true
    window.api
      ?.getBlocked()
      .then((cells) => {
        if (alive) setBlocked(cells)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  function persist(cells: Block[]): void {
    setBlocked(cells)
    void window.api?.saveBlocked(cells)
  }

  function toggle(day: number, period: number): void {
    const exists = blocked.some((cell) => cell.day === day && cell.periods.includes(period))
    if (exists) {
      persist(blocked.filter((cell) => !(cell.day === day && cell.periods.includes(period))))
    } else {
      persist([...blocked, { day, periods: [period] }])
    }
  }

  function clearAll(): void {
    persist([])
  }

  return (
    <section className="card wide" aria-labelledby="planner-title">
      <div className="section-head">
        <h2 id="planner-title">Lập thời khóa biểu</h2>
        <span className="muted">Đã chọn {selectedCourses.length} môn</span>
        <button type="button" onClick={clearAll}>
          Bỏ chọn tất cả
        </button>
      </div>
      <p className="muted">
        Chạm vào ô (thứ/tiết) để đánh dấu bận/nghỉ. Các ô này sẽ được tôn trọng khi tạo thời khóa
        biểu.
      </p>
      <TimetableGrid blocked={blocked} onToggle={toggle} />
    </section>
  )
}
