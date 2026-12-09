import type { UpdateStatus } from '@shared/ipc'

export interface UpdateBannerProps {
  status: UpdateStatus
  onInstall: () => void
  onDismiss: () => void
}

export default function UpdateBanner({
  status,
  onInstall,
  onDismiss
}: UpdateBannerProps): React.JSX.Element | null {
  if (status.state !== 'downloaded') return null
  return (
    <div className="update-banner" role="status">
      <span>
        Đã tải bản cập nhật{status.version ? ` v${status.version}` : ''}. Khởi động lại để áp dụng.
      </span>
      <div className="update-banner-actions">
        <button type="button" onClick={onInstall}>
          Khởi động lại
        </button>
        <button type="button" className="secondary" onClick={onDismiss}>
          Để sau
        </button>
      </div>
    </div>
  )
}
