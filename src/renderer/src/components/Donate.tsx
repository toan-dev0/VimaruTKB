import { useEffect, useRef } from 'react'
import donateQr from '../assets/donate-qr.webp'

export interface DonateButtonProps {
  onOpen: () => void
}

export function DonateButton({ onOpen }: DonateButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      className="donate-button"
      onClick={onOpen}
      aria-label="Ủng hộ VIMARU TKB"
      title="Ủng hộ VIMARU TKB"
    >
      <span aria-hidden="true">♥</span>
      <span className="donate-button-label">Ủng hộ</span>
    </button>
  )
}

export interface DonateDialogProps {
  open: boolean
  onClose: () => void
  onDismissForever: () => void
}

export function DonateDialog({
  open,
  onClose,
  onDismissForever
}: DonateDialogProps): React.JSX.Element | null {
  const dialogRef = useRef<HTMLElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const onCloseRef = useRef(onClose)
  const onDismissRef = useRef(onDismissForever)
  onCloseRef.current = onClose
  onDismissRef.current = onDismissForever

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement as HTMLElement | null
    closeRef.current?.focus()

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const focusable = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ]
      if (focusable.length === 0) return
      const first = focusable[0] as HTMLElement
      const last = focusable[focusable.length - 1] as HTMLElement
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="donate-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        ref={dialogRef}
        className="donate-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="donate-title"
      >
        <div className="donate-dialog-head">
          <h2 id="donate-title">Ủng hộ VIMARU TKB</h2>
          <button
            ref={closeRef}
            type="button"
            className="donate-close"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
          >
            ×
          </button>
        </div>

        <p className="muted">
          Ứng dụng miễn phí, không quảng cáo và không thu thập dữ liệu. Nếu VIMARU TKB giúp bạn tiết
          kiệm thời gian, bạn có thể quét mã QR bằng ứng dụng ngân hàng để ủng hộ tác giả.
        </p>

        <img
          className="donate-qr"
          src={donateQr}
          alt="Mã QR ủng hộ VIMARU TKB"
          width={720}
          height={1280}
        />

        <p className="muted small">
          Việc ủng hộ hoàn toàn tự nguyện và không ảnh hưởng đến tính năng của ứng dụng. Cảm ơn bạn
          đã sử dụng VIMARU TKB.
        </p>

        <div className="donate-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Đóng
          </button>
          <button type="button" className="link-button" onClick={onDismissForever}>
            Không nhắc lại
          </button>
        </div>
      </section>
    </div>
  )
}

export interface DonateToastProps {
  open: boolean
  onOpenDialog: () => void
  onDismiss: () => void
  onDismissForever: () => void
}

export function DonateToast({
  open,
  onOpenDialog,
  onDismiss,
  onDismissForever
}: DonateToastProps): React.JSX.Element | null {
  const dismissRef = useRef(onDismiss)
  dismissRef.current = onDismiss

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => dismissRef.current(), 12000)
    return () => window.clearTimeout(timer)
  }, [open])

  if (!open) return null

  return (
    <div className="donate-toast" role="status" aria-live="polite">
      <div className="donate-toast-title">Ủng hộ VIMARU TKB?</div>
      <p>
        Nếu ứng dụng hữu ích, bạn có thể ủng hộ tác giả. Hoàn toàn tự nguyện và không ảnh hưởng đến
        tính năng.
      </p>
      <div className="donate-toast-actions">
        <button type="button" onClick={onOpenDialog}>
          Xem QR
        </button>
        <button type="button" className="secondary" onClick={onDismiss}>
          Để sau
        </button>
        <button type="button" className="link-button" onClick={onDismissForever}>
          Không nhắc lại
        </button>
      </div>
    </div>
  )
}
