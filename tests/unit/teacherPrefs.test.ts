import { describe, expect, it } from 'vitest'
import {
  getTeacherPreference,
  sanitizeTeacherPreferences,
  toggleTeacherState
} from '@shared/teacherPrefs'

describe('UC-14 teacher preferences', () => {
  it('chuẩn hoá dữ liệu IPC và loại môn/tên không hợp lệ', () => {
    const prefs = sanitizeTeacherPreferences(
      {
        '17209': {
          prefer: [' GV A ', 'GV A', 'GV B'],
          avoid: ['GV B', 'GV C']
        },
        '../x': { prefer: ['GV X'] },
        '17212': { prefer: [1, ''] }
      },
      new Set(['17209', '17212'])
    )
    expect(prefs).toEqual({ '17209': { prefer: ['GV A'], avoid: ['GV B', 'GV C'] } })
  })

  it('không cho một GV vừa prefer vừa avoid', () => {
    const prefs = sanitizeTeacherPreferences({ A1: { prefer: ['X'], avoid: ['X'] } })
    expect(prefs.A1).toEqual({ prefer: [], avoid: ['X'] })
  })

  it('chu kỳ trung lập → thích → tránh → trung lập', () => {
    let prefs = toggleTeacherState({}, '17209', 'GV A')
    expect(getTeacherPreference(prefs, '17209')).toEqual({ prefer: ['GV A'], avoid: [] })
    prefs = toggleTeacherState(prefs, '17209', 'GV A')
    expect(getTeacherPreference(prefs, '17209')).toEqual({ prefer: [], avoid: ['GV A'] })
    prefs = toggleTeacherState(prefs, '17209', 'GV A')
    expect(prefs['17209']).toBeUndefined()
  })
})
