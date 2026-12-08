import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BlockedStore, sanitizeBlocked } from '../../src/main/store/blocked'

describe('UC-05 lưu ô bận', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-blocked-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('chuẩn hoá và loại dữ liệu không hợp lệ', () => {
    const cells = sanitizeBlocked([
      { day: 2, periods: [3, 1, 3] },
      { day: 9, periods: [1] },
      { day: 3, periods: [0, 11] },
      { day: 3, periods: [4] },
      { day: 3, periods: [4] },
      'rác'
    ])
    expect(cells).toEqual([
      { day: 2, periods: [1, 3] },
      { day: 3, periods: [4] }
    ])
  })

  it('lưu và khôi phục ô bận theo đợt', async () => {
    const store = new BlockedStore(dir)
    await store.save('abc123', [{ day: 4, periods: [9, 10] }])
    await expect(store.load('abc123')).resolves.toEqual([{ day: 4, periods: [9, 10] }])
    await expect(store.load('khác')).resolves.toEqual([])
  })

  it('xoá ô bận đã lưu', async () => {
    const store = new BlockedStore(dir)
    await store.save('abc123', [{ day: 2, periods: [1] }])
    await store.clear('abc123')
    await expect(store.load('abc123')).resolves.toEqual([])
  })
})
