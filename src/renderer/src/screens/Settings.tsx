import { useEffect, useState } from 'react'
import type { SettingsView, UpdateStatus } from '@shared/ipc'
import { clearUiState } from '../uiState'

export interface SettingsProps {
  onSwitchAccount?: () => Promise<{ ok: boolean; message?: string }>
}

export default function Settings({ onSwitchAccount }: SettingsProps): React.JSX.Element {
  const [view, setView] = useState<SettingsView | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState('')
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ state: 'idle' })
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [switchError, setSwitchError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    window.api
      ?.getVersion()
      .then((value) => {
        if (alive) setVersion(value)
      })
      .catch(() => undefined)
    window.api
      ?.getUpdateStatus()
      .then((status) => {
        if (alive) setUpdateStatus(status)
      })
      .catch(() => undefined)
    const unsubscribe = window.api?.onUpdateStatus?.((status) => {
      if (alive) setUpdateStatus(status)
    })
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [])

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
          ? 'Đã bật nhớ đăng nhập. Mật khẩu sẽ được lưu bằng kho bảo mật của hệ điều hành trong lần đăng nhập tiếp theo.'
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
    if (
      !window.confirm(
        'Xoá toàn bộ dữ liệu trên máy này (dữ liệu tạm, phiên đăng nhập và mật khẩu đã lưu)?'
      )
    )
      return
    setBusy(true)
    try {
      const result = await window.api.clearData()
      if (result.ok) clearUiState()
      setIsError(!result.ok)
      setMessage(result.ok ? 'Đã xoá dữ liệu trên máy này.' : (result.message ?? 'Không xoá được.'))
    } catch {
      setIsError(true)
      setMessage('Không xoá được dữ liệu trên máy này.')
    } finally {
      setBusy(false)
    }
  }

  async function switchAccount(): Promise<void> {
    if (!onSwitchAccount) return
    setSwitching(true)
    setSwitchError(null)
    try {
      const result = await onSwitchAccount()
      if (!result.ok) setSwitchError(result.message ?? 'Không đăng xuất được tài khoản hiện tại.')
    } catch {
      setSwitchError('Không kết nối được với ứng dụng để đổi tài khoản.')
    } finally {
      setSwitching(false)
    }
  }

  async function checkUpdates(): Promise<void> {
    setCheckingUpdate(true)
    try {
      setUpdateStatus(await window.api.checkForUpdates())
    } catch {
      setUpdateStatus({
        state: 'error',
        message: 'Không kiểm tra được cập nhật. Vui lòng thử lại sau.'
      })
    } finally {
      setCheckingUpdate(false)
    }
  }

  function updateDescription(): string {
    switch (updateStatus.state) {
      case 'checking':
        return 'Đang kiểm tra cập nhật…'
      case 'downloading':
        return `Đang tải bản cập nhật${updateStatus.version ? ` v${updateStatus.version}` : ''}${
          updateStatus.percent !== undefined ? ` (${updateStatus.percent}%)` : ''
        }…`
      case 'downloaded':
        return `Đã tải bản cập nhật${
          updateStatus.version ? ` v${updateStatus.version}` : ''
        }. Khởi động lại để áp dụng.`
      case 'latest':
        return 'Bạn đang dùng phiên bản mới nhất.'
      case 'error':
        return updateStatus.message ?? 'Không kiểm tra được cập nhật. Vui lòng thử lại sau.'
      case 'disabled':
        return updateStatus.message ?? 'Bản phát triển không tự kiểm tra cập nhật.'
      default:
        return 'Chưa kiểm tra cập nhật.'
    }
  }

  return (
    <>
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
            Ghi nhớ đăng nhập (lưu mật khẩu bằng kho bảo mật của hệ điều hành)
          </label>
        </div>

        {view && !view.keyringAvailable && (
          <p className="notice warn">
            Kho bảo mật của hệ điều hành không khả dụng trên máy này. Ứng dụng chỉ lưu phiên đăng
            nhập và không lưu mật khẩu.
          </p>
        )}

        <div className="setting-row">
          <button type="button" onClick={() => void clearData()} disabled={busy}>
            Xoá dữ liệu trên máy này
          </button>
          <span className="muted">
            Xoá dữ liệu tạm, phiên đăng nhập, thời gian bận và mật khẩu đã lưu.
          </span>
        </div>

        {message && (
          <p className={isError ? 'notice error' : 'notice success'} role="status">
            {message}
          </p>
        )}
      </section>

      <section className="card wide" aria-labelledby="account-title">
        <h2 id="account-title">Tài khoản</h2>
        <p className="muted">
          Đăng xuất tài khoản Vimaru hiện tại và quay lại màn hình đăng nhập để dùng tài khoản khác.
          Dữ liệu tạm của kỳ hiện tại vẫn được giữ.
        </p>
        <div className="toolbar">
          <button
            type="button"
            onClick={() => void switchAccount()}
            disabled={switching || !onSwitchAccount}
          >
            {switching ? 'Đang đăng xuất…' : 'Đăng nhập bằng tài khoản khác'}
          </button>
        </div>
        {switchError && (
          <p className="notice error" role="alert">
            {switchError}
          </p>
        )}
      </section>

      <section className="card wide update-card" aria-labelledby="update-title">
        <div className="section-head">
          <h2 id="update-title">Cập nhật ứng dụng</h2>
          <span className="muted">Phiên bản hiện tại: v{version}</span>
        </div>
        <p className="muted update-status">{updateDescription()}</p>
        {updateStatus.state === 'downloading' && updateStatus.percent !== undefined && (
          <div
            className="update-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={updateStatus.percent}
          >
            <span style={{ width: `${updateStatus.percent}%` }} />
          </div>
        )}
        <div className="toolbar">
          {updateStatus.state === 'downloaded' ? (
            <button type="button" onClick={() => void window.api.installUpdate()}>
              Khởi động lại để cập nhật
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void checkUpdates()}
              disabled={checkingUpdate || updateStatus.state === 'checking'}
            >
              {checkingUpdate ? 'Đang kiểm tra…' : 'Kiểm tra cập nhật'}
            </button>
          )}
        </div>
        <p className="muted small">
          Ứng dụng tự kiểm tra bản mới mỗi khi khởi động. Chỉ tải bản phát hành chính thức trên
          GitHub của dự án.
        </p>
      </section>
    </>
  )
}
