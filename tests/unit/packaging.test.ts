import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')

interface BuilderConfig {
  appId: string
  productName: string
  files: string[]
  win: { target: Array<{ target: string }> }
  linux: { target: string[] }
}

const config = parse(readFileSync(resolve(root, 'electron-builder.yml'), 'utf8')) as BuilderConfig
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
}

describe('T-02 cấu hình đóng gói', () => {
  it('khai báo appId, productName và icon', () => {
    expect(config.appId).toBe('vn.edu.vimaru.tkb')
    expect(config.productName).toBe('VIMARU TKB')
    expect(existsSync(resolve(root, 'build/icon.png'))).toBe(true)
  })

  it('có target Windows (nsis + portable) và Linux (AppImage + deb)', () => {
    const winTargets = config.win.target.map((t) => t.target)
    expect(winTargets).toContain('nsis')
    expect(winTargets).toContain('portable')
    expect(config.linux.target).toContain('AppImage')
    expect(config.linux.target).toContain('deb')
  })

  it('có script dist:win và dist:linux', () => {
    expect(pkg.scripts['dist:win']).toContain('electron-builder --win')
    expect(pkg.scripts['dist:linux']).toContain('electron-builder --linux')
  })

  it('chỉ đóng gói out/ và package.json, không kéo nguồn thừa', () => {
    expect(config.files).toContain('out/**/*')
    expect(config.files).toContain('package.json')
    expect(config.files).toContain('!docs/**')
    expect(config.files).toContain('!tests/**')
  })

  it('không khai báo devDependency trùng trong dependencies', () => {
    const overlap = Object.keys(pkg.dependencies ?? {}).filter(
      (name) => name in (pkg.devDependencies ?? {})
    )
    expect(overlap).toEqual([])
  })
})
