import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const roots = ['src/renderer', 'src/main', 'src/services', 'src/shared'].map((path) =>
  resolve(__dirname, '../..', path)
)

function sourceFiles(dir: string): string[] {
  const result: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) result.push(...sourceFiles(path))
    else if (path.endsWith('.ts') || path.endsWith('.tsx') || path.endsWith('.html')) {
      result.push(path)
    }
  }
  return result
}

describe('Glossary giao diện', () => {
  const files = roots.flatMap((root) => sourceFiles(root))
  const text = files.map((file) => readFileSync(file, 'utf8')).join('\n')

  it('dùng thống nhất "giảng viên", không dùng "giáo viên"', () => {
    expect(text).not.toMatch(/giáo viên/i)
    expect(text).not.toMatch(/\bGV\b/)
  })

  it('dùng thống nhất "học kỳ" và "Không đủ điều kiện"', () => {
    expect(text).not.toContain('kỳ học')
    expect(text).not.toContain('Không đủ ĐK')
  })

  it('không lộ thuật ngữ nội bộ ra giao diện', () => {
    for (const term of [
      'tiến trình chính',
      'OS keyring',
      'plaintext',
      'Tạo cái khác',
      'Bỏ chọn tất cả',
      'Xuất ảnh TKB',
      'Xuất phiếu text',
      'Chạm vào ô'
    ]) {
      expect(text).not.toContain(term)
    }
  })
})
