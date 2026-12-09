import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DONATE_COOLDOWN_MS,
  DONATE_GENERATION_THRESHOLD,
  DonateStore
} from '../../src/main/store/donate'

describe('UC-16 trạng thái nhắc ủng hộ', () => {
  let dir: string
  let store: DonateStore

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-donate-'))
    store = new DonateStore(dir)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('chỉ nhắc sau 3 lần tạo thành công', async () => {
    const now = Date.parse('2026-12-09T10:00:00.000Z')
    expect((await store.recordGeneration(now)).shouldNotify).toBe(false)
    expect((await store.recordGeneration(now + 1000)).shouldNotify).toBe(false)
    const third = await store.recordGeneration(now + 2000)
    expect(third.shouldNotify).toBe(true)
    expect(third.state.generationCount).toBe(0)
    expect(third.state.lastNoticeAt).toBe(new Date(now + 2000).toISOString())
  })

  it('cooldown 10 phút chặn nhắc liên tục', async () => {
    const base = Date.parse('2026-12-09T10:00:00.000Z')
    await store.recordGeneration(base)
    await store.recordGeneration(base)
    await store.recordGeneration(base)
    // Đủ 3 lần nhưng chưa qua cooldown
    await store.recordGeneration(base + 1000)
    await store.recordGeneration(base + 2000)
    const stillCooling = await store.recordGeneration(base + 3000)
    expect(stillCooling.shouldNotify).toBe(false)
    const afterCooldown = await store.recordGeneration(base + DONATE_COOLDOWN_MS + 4000)
    expect(afterCooldown.shouldNotify).toBe(true)
  })

  it('không nhắc lại vĩnh viễn sau khi tắt', async () => {
    await store.dismiss()
    for (let i = 0; i < DONATE_GENERATION_THRESHOLD * 3; i += 1) {
      const result = await store.recordGeneration(Date.parse('2026-12-09T10:00:00.000Z') + i * 1000)
      expect(result.shouldNotify).toBe(false)
    }
  })

  it('lưu trạng thái qua lần mở app mới', async () => {
    const now = Date.parse('2026-12-09T10:00:00.000Z')
    await store.recordGeneration(now)
    await store.recordGeneration(now)
    const reopened = new DonateStore(dir)
    const third = await reopened.recordGeneration(now + 1000)
    expect(third.shouldNotify).toBe(true)
  })

  it('bỏ qua file trạng thái hỏng', async () => {
    const { writeFile } = await import('node:fs/promises')
    await writeFile(join(dir, 'donate.json'), '{not json', 'utf8')
    await expect(store.get()).resolves.toEqual({
      generationCount: 0,
      lastNoticeAt: null,
      dismissedForever: false
    })
  })
})
