import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@renderer/App'

describe('T-01 màn hình mặc định', () => {
  it('render màn hình mặc định của app', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'VIMARU TKB' })).toBeInTheDocument()
  })
})
