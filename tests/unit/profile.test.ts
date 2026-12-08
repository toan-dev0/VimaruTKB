import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ProfileStore, readStudentProfile } from '../../src/main/accounts/profile'

describe('UC-13 lấy tên sinh viên', () => {
  it('đọc tên và mã sinh viên từ DOM', async () => {
    const session = {
      async eval<T>() {
        return { name: 'Nguyễn Văn A', studentId: '123456' } as unknown as T
      }
    }
    await expect(readStudentProfile(session)).resolves.toEqual({
      name: 'Nguyễn Văn A',
      studentId: '123456'
    })
  })

  it('trả null khi không tìm thấy hoặc lỗi DOM', async () => {
    await expect(readStudentProfile({ async eval<T>() { return null as T } })).resolves.toBeNull()
    await expect(
      readStudentProfile({ async eval<T>(): Promise<T> { throw new Error('boom') } })
    ).resolves.toBeNull()
  })
})

describe('UC-13 lưu profile tài khoản chính', () => {
  let dir: string
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-profile-'))
  })
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('lưu và đọc lại profile (không chứa mật khẩu)', async () => {
    const store = new ProfileStore(dir)
    await store.save({ studentId: '123456', name: 'Nguyễn Văn A' })
    await expect(store.load()).resolves.toEqual({ studentId: '123456', name: 'Nguyễn Văn A' })
  })
})
