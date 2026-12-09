import { describe, expect, it } from 'vitest'
import {
  isChieu,
  isSang,
  overlaps,
  overlapsAny,
  parseLich,
  parseLichAll,
  parsePeriodList
} from '@shared/time'

describe('T-05 parse lịch', () => {
  const cases: Array<[string, { day: number; periods: number[]; room?: string } | null]> = [
    ['Thứ 5 - Tiết 6, 7, 8 - Phòng 310-A4', { day: 5, periods: [6, 7, 8], room: '310-A4' }],
    ['Thứ 2 - Tiết 1-3 - Phòng 101-A1', { day: 2, periods: [1, 2, 3], room: '101-A1' }],
    ['Thứ 7 - Tiết 10 - Phòng Sân 2', { day: 7, periods: [10], room: 'Sân 2' }],
    ['không phải lịch', null]
  ]

  it.each(cases)('parse %s', (input, expected) => {
    expect(parseLich(input)).toEqual(expected)
  })

  it('parse đủ nhiều dòng lịch trong một chuỗi', () => {
    const blocks = parseLichAll(
      'Từ ngày 15/02/2027<br>Thứ 3 - Tiết 1, 2 - Phòng Sân 1<br>Thứ 5 - Tiết 1, 2 - Phòng Sân 2'
    )
    expect(blocks.map((b) => b.day)).toEqual([3, 5])
    expect(blocks.map((b) => b.startDate)).toEqual(['2027-02-15', '2027-02-15'])
    expect(blocks.map((b) => b.endDate)).toEqual([undefined, undefined])
  })

  it('parse khoảng ngày từ ngày đến ngày', () => {
    const blocks = parseLichAll(
      'Từ ngày 15/02/2027 đến ngày 29/05/2027 | Thứ 3 - Tiết 6, 7 - Phòng 312-A4'
    )
    expect(blocks[0]).toMatchObject({
      day: 3,
      periods: [6, 7],
      room: '312-A4',
      startDate: '2027-02-15',
      endDate: '2027-05-29'
    })
  })

  it('parse danh sách tiết có khoảng và số lẻ', () => {
    expect(parsePeriodList('1, 3-5, 10')).toEqual([1, 3, 4, 5, 10])
    expect(parsePeriodList('')).toEqual([])
  })
})

describe('T-05 biên sáng/chiều 5/6', () => {
  it('phân loại đúng tiết sáng 1–5', () => {
    expect(isSang(1)).toBe(true)
    expect(isSang(5)).toBe(true)
    expect(isSang(6)).toBe(false)
    expect(isSang(0)).toBe(false)
  })

  it('phân loại đúng tiết chiều 6–10', () => {
    expect(isChieu(6)).toBe(true)
    expect(isChieu(10)).toBe(true)
    expect(isChieu(5)).toBe(false)
    expect(isChieu(11)).toBe(false)
  })
})

describe('T-05 giao nhau', () => {
  it('giao khi cùng thứ và trùng tiết', () => {
    expect(overlaps({ day: 2, periods: [1, 2, 3] }, { day: 2, periods: [3, 4] })).toBe(true)
  })

  it('không giao khi khác thứ', () => {
    expect(overlaps({ day: 2, periods: [1, 2] }, { day: 3, periods: [1, 2] })).toBe(false)
  })

  it('không giao khi tiết liền kề', () => {
    expect(overlaps({ day: 4, periods: [1, 2] }, { day: 4, periods: [3, 4] })).toBe(false)
  })

  it('overlapsAny kiểm tra một ô với danh sách', () => {
    const blocks = [
      { day: 2, periods: [1, 2] },
      { day: 6, periods: [9, 10] }
    ]
    expect(overlapsAny({ day: 6, periods: [10] }, blocks)).toBe(true)
    expect(overlapsAny({ day: 6, periods: [1] }, blocks)).toBe(false)
  })
})
