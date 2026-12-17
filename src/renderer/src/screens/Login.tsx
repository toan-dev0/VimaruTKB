import { useState, type FormEvent } from 'react'
import type { LoginProgress } from '@shared/ipc'

export interface LoginProps {
  onSuccess?: () => void
}

export default function Login({ onSuccess }: LoginProps): React.JSX.Element {
  const [studentId, setStudentId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<LoginProgress | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    setProgress(null)
    const unsubscribe = window.api.onLoginProgress?.((next) => setProgress(next))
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
      unsubscribe?.()
      // Không giữ mật khẩu trong bộ nhớ UI sau khi gửi.
      setPassword('')
      setBusy(false)
    }
  }

  return (
    <section className="card login-card" aria-labelledby="login-title">
      <h2 id="login-title">Đăng nhập tài khoản Vimaru</h2>
      <p className="muted">
        Dùng tài khoản bạn vẫn đăng nhập tại <strong>dktt.vimaru.edu.vn</strong>. Tài khoản thường
        là mã sinh viên.
      </p>

      <div className="login-security" role="note">
        <strong>Cam kết bảo mật:</strong> ứng dụng chủ yếu đọc dữ liệu; chỉ bấm Đăng ký khi bạn xác
        nhận ở nút “Tự động đăng ký”. Mật khẩu chỉ dùng để đăng nhập trực tiếp vào
        dktt.vimaru.edu.vn; mặc định không lưu trên máy và không gửi đến máy chủ nào khác. Nếu bạn
        bật “Ghi nhớ đăng nhập”, mật khẩu chỉ được lưu bằng kho bảo mật của hệ điều hành.
      </div>

      <form onSubmit={handleSubmit} className="form-grid">
        <label htmlFor="studentId">
          Tài khoản Vimaru <span className="field-hint">(thường là mã sinh viên)</span>
        </label>
        <input
          id="studentId"
          name="studentId"
          autoComplete="username"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          required
        />
        <label htmlFor="password">Mật khẩu</label>
        <div className="password-row">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="link-button password-toggle"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            {showPassword ? 'Ẩn' : 'Hiện'}
          </button>
        </div>
        <div className="form-actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập Vimaru'}
          </button>
        </div>
      </form>
      {busy && progress && (
        <p className="notice info" role="status">
          {progress.phase === 'queue'
            ? `Bạn đang trong hàng đợi${progress.position ? ` – vị trí ${progress.position}` : ''}.`
            : progress.message}
          {progress.detail && <span className="muted"> {progress.detail}</span>}
        </p>
      )}
      {message && <p className="notice success">{message}</p>}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
