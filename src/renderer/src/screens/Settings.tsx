import { useEffect, useState } from 'react'
import type { SettingsView } from '@shared/ipc'

export default function Settings(): React.JSX.Element {
  const [view, setView] = useState<SettingsView | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    window.api
      ?.getSettings()
      .then((loaded) => {
        if (alive) setView(loaded)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  async function toggleRemember(enabled: boolean): Promise<void> {
    setBusy(true)
    try {
      const next = await window.api.setRememberLogin(enabled)
      setView(next)
      setIsError(false)
      setMessage(
        enabled
          ? 'Đã bật nhớ đăng nhập. Mật khẩu sẽ được lưu bằng OS keyring ở lần đăng nhập tới.'
          : 'Đã tắt nhớ đăng nhập và xoá mật khẩu đã lưu.'
      )
    } catch {
      setIsError(true)
      setMessage('Không đổi được cài đặt nhớ đăng nhập.')
    } finally {
      setBusy(false)
    }
  }

  async function clearData(): Promise<void> {
    if (!window.confirm('Xoá toàn bộ dữ liệu cục bộ (cache, phiên, mật khẩu đã lưu)?')) return
    setBusy(true)
    try {
      const result = await window.api.clearData()
      setIsError(!result.ok)
      setMessage(result.ok ? 'Đã xoá dữ liệu cục bộ.' : (result.message ?? 'Không xoá được.'))
    } catch {
      setIsError(true)
      setMessage('Không xoá được dữ liệu cục bộ.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card wide" aria-labelledby="settings-title">
      <h2 id="settings-title">Cài đặt</h2>

      <div className="setting-row">
        <label htmlFor="remember-login">
          <input
            id="remember-login"
            type="checkbox"
            checked={view?.rememberLogin ?? false}
            disabled={busy || !view}
            onChange={(event) => void toggleRemember(event.target.checked)}
          />
          Nhớ đăng nhập (lưu mật khẩu bằng OS keyring, không plaintext)
        </label>
      </div>

      {view && !view.keyringAvailable && (
        <p className="notice warn">
          OS keyring không khả dụng trên máy này. App chỉ lưu phiên (cookie), không lưu mật khẩu.
        </p>
      )}

      <div className="setting-row">
        <button type="button" onClick={() => void clearData()} disabled={busy}>
          Xoá dữ liệu cục bộ
        </button>
        <span className="muted">Xoá cache, phiên đăng nhập, ô bận và mật khẩu đã lưu.</span>
      </div>

      {message && (
        <p className={isError ? 'notice error' : 'notice success'} role="status">
          {message}
        </p>
      )}
    </section>
  )
}
