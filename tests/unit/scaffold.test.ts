import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SECURE_WEB_PREFERENCES, buildWebPreferences } from '../../src/main/windowOptions'

const root = resolve(__dirname, '../..')

describe('T-01 khung dự án', () => {
  it('có script dev/build/typecheck/lint và entry main đúng', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
      main: string
      scripts: Record<string, string>
    }
    expect(pkg.scripts.dev).toBeTruthy()
    expect(pkg.scripts.build).toBeTruthy()
    expect(pkg.scripts.typecheck).toBeTruthy()
    expect(pkg.scripts.lint).toBeTruthy()
    expect(pkg.main).toBe('./out/main/index.js')
    expect(existsSync(resolve(root, 'electron.vite.config.ts'))).toBe(true)
  })

  it('có đủ ba tầng main/preload/renderer', () => {
    expect(existsSync(resolve(root, 'src/main/index.ts'))).toBe(true)
    expect(existsSync(resolve(root, 'src/preload/index.ts'))).toBe(true)
    expect(existsSync(resolve(root, 'src/renderer/index.html'))).toBe(true)
  })
})

describe('T-01 bảo mật renderer', () => {
  it('bật contextIsolation, tắt nodeIntegration', () => {
    expect(SECURE_WEB_PREFERENCES.contextIsolation).toBe(true)
    expect(SECURE_WEB_PREFERENCES.nodeIntegration).toBe(false)
    expect(SECURE_WEB_PREFERENCES.nodeIntegrationInWorker).toBe(false)
  })

  it('IPC chỉ đi qua preload đã khai báo', () => {
    const prefs = buildWebPreferences('/tmp/preload.js')
    expect(prefs.preload).toBe('/tmp/preload.js')
    expect(prefs.contextIsolation).toBe(true)

    const preload = readFileSync(resolve(root, 'src/preload/index.ts'), 'utf8')
    expect(preload).toContain('contextBridge.exposeInMainWorld')
    expect(preload).toContain('ipcRenderer.invoke')
    expect(preload).not.toContain('nodeIntegration')
    expect(preload).not.toContain('exposeInMainWorld(\'ipcRenderer\'')
  })
})
