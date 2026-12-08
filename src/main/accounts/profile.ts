import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BrowserSession } from '../automation/browserSession'

const SCHEMA_VERSION = 1

export interface StudentProfile {
  studentId: string
  name: string
}

const PROFILE_SCRIPT =
  '(function(){' +
  "var nodes=Array.prototype.slice.call(document.querySelectorAll('span,div'));" +
  'var el=nodes.find(function(n){return n.children.length===0 && /^Khoa .+-\\d+$/.test((n.textContent||"").trim())});' +
  'if(!el)return null;' +
  'var m=((el.textContent||"").trim()).match(/^(.+)-(\\d+)$/);' +
  'var parent=el.parentElement;' +
  'var lines=parent?((parent.innerText||"").split("\\n").map(function(s){return s.trim()}).filter(Boolean)):[];' +
  'var name=lines.find(function(line){return line.length>1 && !/^Khoa /.test(line)});' +
  'return {name:name||null, studentId:m?m[2]:null};' +
  '})()'

/** Lấy tên + mã sinh viên từ topbar Vimaru (chỉ đọc DOM). */
export async function readStudentProfile(
  session: Pick<BrowserSession, 'eval'>
): Promise<StudentProfile | null> {
  try {
    const result = await session.eval<{ name: string | null; studentId: string | null } | null>(
      PROFILE_SCRIPT
    )
    if (!result?.name) return null
    return { name: result.name, studentId: result.studentId ?? '' }
  } catch {
    return null
  }
}

export class ProfileStore {
  constructor(private readonly baseDir: string) {}

  private path(): string {
    return join(this.baseDir, 'profile.json')
  }

  async save(profile: StudentProfile): Promise<void> {
    await mkdir(this.baseDir, { recursive: true })
    const tmp = `${this.path()}.tmp`
    await writeFile(tmp, JSON.stringify({ schemaVersion: SCHEMA_VERSION, profile }), 'utf8')
    await rename(tmp, this.path())
  }

  async load(): Promise<StudentProfile | null> {
    try {
      const raw = await readFile(this.path(), 'utf8')
      const parsed = JSON.parse(raw) as {
        schemaVersion?: number
        profile?: Partial<StudentProfile>
      }
      if (parsed.schemaVersion !== SCHEMA_VERSION) return null
      if (typeof parsed.profile?.name !== 'string') return null
      return {
        studentId: typeof parsed.profile.studentId === 'string' ? parsed.profile.studentId : '',
        name: parsed.profile.name
      }
    } catch {
      return null
    }
  }
}

export const PROFILE_SCHEMA_VERSION = SCHEMA_VERSION
