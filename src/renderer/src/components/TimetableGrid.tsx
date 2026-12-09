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
  const placed = new Map<string, { label: string; title: string; identity: string }>()
  for (const assignment of placements) {
    const name = courseNames[assignment.courseCode] ?? assignment.courseCode
    const components = (assignment.section.components ?? []).filter(
      (component) => !component.cohort || component.cohort === assignment.cohort
    )
    const entries =
      components.length > 0
        ? components.map((component) => ({
            label: component.cohort ? `${name} (${component.cohort})` : name,
            title: `${name} · ${component.name}`,
            blocks: component.blocks.length > 0 ? component.blocks : assignment.blocks
          }))
        : [
            {
              label: assignment.cohort ? `${name} (${assignment.cohort})` : name,
              title: `${name} · ${assignment.sectionId}${
                assignment.cohort ? `.${assignment.cohort}` : ''
              }`,
              blocks: assignment.blocks
            }
          ]
    for (const entry of entries) {
      for (const block of entry.blocks) {
        const identity = `${entry.title}|${block.day}|${block.periods.join(',')}|${block.room ?? ''}`
        for (const period of block.periods) {
          placed.set(cellKey(block.day, period), {
            label: entry.label,
            title: entry.title,
            identity
          })
        }
      }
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
                  const previous = period > 1 ? placed.get(cellKey(day, period - 1)) : undefined
                  const next = period < 10 ? placed.get(cellKey(day, period + 1)) : undefined
                  const isContinuation = Boolean(
                    placedCell && previous && previous.identity === placedCell.identity
                  )
                  const hasContinuation = Boolean(
                    placedCell && next && next.identity === placedCell.identity
                  )
                  const label = placedCell?.label
                  const classes = ['cell']
                  if (isBlocked) classes.push('blocked')
                  if (label) classes.push('placed')
                  const cellClasses = ['cell-slot']
                  if (isContinuation) cellClasses.push('merged-top')
                  if (hasContinuation) cellClasses.push('merged-bottom')
                  return (
                    <td key={day} className={cellClasses.join(' ')}>
                      <button
                        type="button"
                        className={classes.join(' ')}
                        aria-label={`Thứ ${day} tiết ${period}`}
                        aria-pressed={isBlocked}
                        title={placedCell?.title}
                        disabled={readOnly}
                        onClick={() => onToggle?.(day, period)}
                      >
                        {isContinuation ? '' : (label ?? (isBlocked ? 'Bận' : ''))}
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
