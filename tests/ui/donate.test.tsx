import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DonateButton, DonateDialog, DonateToast } from '@renderer/components/Donate'

describe('UC-16 giao diện ủng hộ', () => {
  it('nút header mở được hộp thoại QR', () => {
    const onOpen = vi.fn()
    render(<DonateButton onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ủng hộ VIMARU TKB' }))
    expect(onOpen).toHaveBeenCalled()
  })

  it('hộp thoại có QR, đóng và không nhắc lại', () => {
    const onClose = vi.fn()
    const onDismiss = vi.fn()
    render(<DonateDialog open onClose={onClose} onDismissForever={onDismiss} />)

    expect(screen.getByRole('dialog', { name: 'Ủng hộ VIMARU TKB' })).toBeInTheDocument()
    expect(screen.getByAltText('Mã QR ủng hộ VIMARU TKB')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }))
    expect(onClose).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Không nhắc lại' }))
    expect(onDismiss).toHaveBeenCalled()
  })

  it('thông báo nhỏ có các lựa chọn cần thiết', () => {
    const onOpenDialog = vi.fn()
    const onDismiss = vi.fn()
    const onNever = vi.fn()
    render(
      <DonateToast
        open
        onOpenDialog={onOpenDialog}
        onDismiss={onDismiss}
        onDismissForever={onNever}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Xem QR' }))
    expect(onOpenDialog).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Để sau' }))
    expect(onDismiss).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Không nhắc lại' }))
    expect(onNever).toHaveBeenCalled()
  })
})
