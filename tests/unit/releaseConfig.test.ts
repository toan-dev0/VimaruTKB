import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
  version: string
  repository?: { url?: string }
  dependencies: Record<string, string>
  scripts: Record<string, string>
}
const builder = parse(readFileSync(resolve(root, 'electron-builder.yml'), 'utf8')) as {
  publish?: { provider?: string; owner?: string; repo?: string }
}
const workflow = readFileSync(resolve(root, '.github/workflows/release.yml'), 'utf8')
const updaterSource = readFileSync(resolve(root, 'src/main/updater.ts'), 'utf8')

describe('UC-17 cấu hình phát hành & tự cập nhật', () => {
  it('có electron-updater và script phát hành', () => {
    expect(pkg.dependencies['electron-updater']).toBeTruthy()
    expect(pkg.scripts['release:patch']).toContain('npm version patch')
    expect(pkg.scripts['release:patch']).toContain('git push')
    expect(pkg.repository?.url).toContain('github.com/toan-dev0/VimaruTKB')
  })

  it('publish GitHub đúng repo', () => {
    expect(builder.publish).toMatchObject({
      provider: 'github',
      owner: 'toan-dev0',
      repo: 'VimaruTKB'
    })
  })

  it('kiểm tra cập nhật ngay khi mở app, không có setTimeout trễ', () => {
    expect(updaterSource).toContain('void check()')
    expect(updaterSource).not.toContain('setTimeout')
  })

  it('chỉ dùng bộ cài AppImage tùy chỉnh khi có APPIMAGE; deb dùng electron-updater', () => {
    expect(updaterSource).toContain("process.platform === 'linux' && process.env.APPIMAGE")
    expect(updaterSource).toContain('quitAndInstall(false, true)')
  })

  it('workflow chạy theo tag và tạo release kèm latest yml', () => {
    expect(workflow).toContain('tags:')
    expect(workflow).toContain("'v*'")
    expect(workflow).toContain('softprops/action-gh-release')
    expect(workflow).toContain('latest-linux.yml')
    expect(workflow).toContain('latest.yml')
    expect(workflow).toContain('contents: write')
  })
})
