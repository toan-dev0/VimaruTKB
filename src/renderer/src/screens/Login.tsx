import { useState, type FormEvent } from 'react'

export interface LoginProps {
  onSuccess?: () => void
}

export default function Login({ onSuccess }: LoginProps): React.JSX.Element {
  const [studentId, setStudentId] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const result = await window.api.login({ studentId, password })
      if (result.ok) {
        setMessage('Đăng nhập thành công. Phiên làm việc đã được lưu.')
        onSuccess?.()
      } else {
        setError(result.message ?? 'Đăng nhập thất bại.')
      }
    } catch {
      setError('Không kết nối được với ứng dụng. Vui lòng thử lại.')
    } finally {
      // Không giữ mật khẩu trong bộ nhớ UI sau khi gửi.
      setPassword('')
      setBusy(false)
    }
  }

  return (
    <section className="card login-card" aria-labelledby="login-title">
      <h2 id="login-title">Đăng nhập Vimaru</h2>
      <p className="muted">
        Ứng dụng chỉ đọc dữ liệu. Mật khẩu chỉ dùng để đăng nhập và không được lưu lại.
      </p>
      <form onSubmit={handleSubmit} className="form-grid">
        <label htmlFor="studentId">Mã sinh viên</label>
        <input
          id="studentId"
          name="studentId"
          autoComplete="username"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          required
        />
        <label htmlFor="password">Mật khẩu</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="form-actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </div>
      </form>
      {message && <p className="notice success">{message}</p>}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
