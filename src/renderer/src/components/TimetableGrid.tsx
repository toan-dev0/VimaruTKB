import { Fragment } from 'react'
import { DAYS, PERIODS } from '@shared/time'
import type { Block } from '@shared/types'
import type { PlacedSection } from '@services/solver'

export interface TimetableGridProps {
  blocked: Block[]
  placements?: PlacedSection[]
  courseNames?: Record<string, string>
  readOnly?: boolean
  onToggle?: (day: number, period: number) => void
}

function cellKey(day: number, period: number): string {
  return `${day}-${period}`
}

export default function TimetableGrid({
  blocked,
  placements = [],
  courseNames = {},
  readOnly = false,
  onToggle
}: TimetableGridProps): React.JSX.Element {
  const blockedSet = new Set(blocked.flatMap((b) => b.periods.map((p) => cellKey(b.day, p))))
  const placed = new Map<string, { label: string; title: string }>()
  for (const assignment of placements) {
    const label = courseNames[assignment.courseCode] ?? assignment.courseCode
    const title = `${label} · ${assignment.sectionId}${
      assignment.cohort ? `.${assignment.cohort}` : ''
    }`
    for (const block of assignment.blocks) {
      for (const period of block.periods) placed.set(cellKey(block.day, period), { label, title })
    }
  }

  return (
    <div className="timetable-wrap">
      <table className="timetable">
        <thead>
          <tr>
            <th scope="col">Tiết</th>
            {DAYS.map((day) => (
              <th key={day} scope="col">
                Thứ {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERIODS.map((period) => (
            <Fragment key={period}>
              {period === 6 && (
                <tr className="day-divider">
                  <td colSpan={DAYS.length + 1}>Sáng · Chiều</td>
                </tr>
              )}
              <tr>
                <th scope="row">{period}</th>
                {DAYS.map((day) => {
                  const key = cellKey(day, period)
                  const isBlocked = blockedSet.has(key)
                  const placedCell = placed.get(key)
                  const label = placedCell?.label
                  const classes = ['cell']
                  if (isBlocked) classes.push('blocked')
                  if (label) classes.push('placed')
                  return (
                    <td key={day}>
                      <button
                        type="button"
                        className={classes.join(' ')}
                        aria-label={`Thứ ${day} tiết ${period}`}
                        aria-pressed={isBlocked}
                        title={placedCell?.title}
                        disabled={readOnly}
                        onClick={() => onToggle?.(day, period)}
                      >
                        {label ?? (isBlocked ? 'Bận' : '')}
                      </button>
                    </td>
                  )
                })}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
