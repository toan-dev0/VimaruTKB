import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import UpdateBanner from '@renderer/components/UpdateBanner'

describe('UC-17 thông báo cập nhật', () => {
  it('chỉ hiện khi đã tải xong và có hành động khởi động lại', () => {
    const onInstall = vi.fn()
    const onDismiss = vi.fn()
    render(
      <UpdateBanner
        status={{ state: 'downloaded', version: '0.2.0' }}
        onInstall={onInstall}
        onDismiss={onDismiss}
      />
    )
    expect(screen.getByText(/Đã tải bản cập nhật v0.2.0/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Khởi động lại' }))
    expect(onInstall).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Để sau' }))
    expect(onDismiss).toHaveBeenCalled()
  })

  it('không hiện với trạng thái đang kiểm tra/đang tải', () => {
    const { container } = render(
      <UpdateBanner status={{ state: 'checking' }} onInstall={vi.fn()} onDismiss={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
