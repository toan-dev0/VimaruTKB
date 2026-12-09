import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SettingsService, type Keyring } from '../../src/main/store/settings'

class FakeKeyring implements Keyring {
  available = true
  isAvailable(): boolean {
    return this.available
  }
  encrypt(text: string): string {
    return Buffer.from(`enc:${text}`, 'utf8').toString('base64')
  }
  decrypt(payload: string): string {
    return Buffer.from(payload, 'base64').toString('utf8').replace(/^enc:/, '')
  }
}

describe('UC-12 cài đặt nhớ đăng nhập', () => {
  let dir: string
  let keyring: FakeKeyring
  let service: SettingsService

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vimaru-settings-'))
    keyring = new FakeKeyring()
    service = new SettingsService(dir, keyring, dir)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('mặc định tắt nhớ đăng nhập', async () => {
    await expect(service.get()).resolves.toEqual({ rememberLogin: false, keyringAvailable: true })
  })

  it('bật/tắt nhớ đăng nhập đúng hành vi', async () => {
    await service.setRememberLogin(true)
    expect((await service.get()).rememberLogin).toBe(true)
    await service.setRememberLogin(false)
    expect((await service.get()).rememberLogin).toBe(false)
  })

  it('không lưu mật khẩu khi chưa bật nhớ', async () => {
    await service.rememberCredentials({ studentId: 'SV001', password: 'secret-value' })
    await expect(service.getRemembered()).resolves.toBeNull()
  })

  it('lưu mật khẩu qua keyring (không plaintext) khi đã bật', async () => {
    await service.setRememberLogin(true)
    await service.rememberCredentials({ studentId: 'SV001', password: 'secret-value' })

    const remembered = await service.getRemembered()
    expect(remembered).toEqual({ studentId: 'SV001', password: 'secret-value' })

    const raw = await readFile(join(dir, 'credentials.bin'), 'utf8')
    expect(raw).not.toContain('secret-value')
    expect(raw).not.toContain('SV001')
    expect(Buffer.from(raw, 'base64').toString('utf8')).toContain('enc:')
  })

  it('tắt nhớ đăng nhập thì xoá mật khẩu đã lưu', async () => {
    await service.setRememberLogin(true)
    await service.rememberCredentials({ studentId: 'SV001', password: 'secret-value' })
    await service.setRememberLogin(false)
    await expect(service.getRemembered()).resolves.toBeNull()
    await expect(readdir(dir)).resolves.not.toContain('credentials.bin')
  })

  it('keyring không khả dụng thì chỉ lưu phiên, không lưu mật khẩu', async () => {
    keyring.available = false
    await service.setRememberLogin(true)
    expect((await service.get()).keyringAvailable).toBe(false)
    await service.rememberCredentials({ studentId: 'SV001', password: 'secret-value' })
    await expect(service.getRemembered()).resolves.toBeNull()
  })

  it('xoá sạch cache, phiên, ô bận, cài đặt và keyring', async () => {
    await writeFile(join(dir, 'session.json'), '{}', 'utf8')
    await writeFile(join(dir, 'curriculum.json'), '{}', 'utf8')
    await writeFile(join(dir, 'blocked-abc.json'), '{}', 'utf8')
    await writeFile(join(dir, 'profile.json'), '{}', 'utf8')
    await writeFile(join(dir, 'donate.json'), '{}', 'utf8')
    await mkdir(join(dir, 'accounts', 'acct-x'), { recursive: true })
    await writeFile(join(dir, 'accounts', 'acct-x', 'curriculum.json'), '{}', 'utf8')
    await service.setRememberLogin(true)
    await service.rememberCredentials({ studentId: 'SV001', password: 'secret-value' })

    await service.clearAll()
    expect(await readdir(dir)).toEqual([])
  })
})
