import { describe, expect, it } from 'vitest'
import { buildIcs, type IcsAssignment } from '../../src/main/export/ics'

const assignment: IcsAssignment = {
  courseCode: '17209',
  sectionId: 'N04',
  cohort: 'TH1',
  teacher: 'Nguyễn Vương Thịnh',
  blocks: [{ day: 3, periods: [6, 7], room: '312-A4' }]
}

describe('UC-11 xuất .ics', () => {
  it('sinh VEVENT đúng ngày/giờ/tiết và lặp tuần', () => {
    const ics = buildIcs([assignment], { startDate: '2027-02-15', weeks: 16 })
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('END:VCALENDAR')
    expect(ics).toContain('DTSTART:20270216T130000')
    expect(ics).toContain('DTEND:20270216T143500')
    expect(ics).toContain('RRULE:FREQ=WEEKLY;COUNT=16')
    expect(ics).toContain('SUMMARY:17209 N04.TH1')
    expect(ics).toContain('LOCATION:312-A4')
    expect(ics).toContain('DESCRIPTION:Nguyễn Vương Thịnh')
    expect(ics.includes('\r\n')).toBe(true)
  })

  it('môn thể thao 2 buổi/tuần sinh 2 sự kiện', () => {
    const sport: IcsAssignment = {
      courseCode: '27101',
      sectionId: 'N02',
      blocks: [
        { day: 3, periods: [1, 2], room: 'Sân 1' },
        { day: 5, periods: [1, 2], room: 'Sân 2' }
      ]
    }
    const ics = buildIcs([sport], { startDate: '2027-02-15' })
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
    expect(ics).toContain('DTSTART:20270216T070000')
    expect(ics).toContain('DTSTART:20270218T070000')
  })

  it('escape ký tự đặc biệt theo RFC 5545', () => {
    const ics = buildIcs(
      [{ ...assignment, teacher: 'A;B,C\nD' }],
      { startDate: '2027-02-15' }
    )
    expect(ics).toContain('DESCRIPTION:A\\;B\\,C\\nD')
  })

  it('bỏ qua block không có giờ tiết hợp lệ', () => {
    const ics = buildIcs(
      [{ ...assignment, blocks: [{ day: 9, periods: [99], room: 'X' }] }],
      { startDate: '2027-02-15' }
    )
    expect(ics.match(/BEGIN:VEVENT/g) ?? []).toHaveLength(0)
  })
})
