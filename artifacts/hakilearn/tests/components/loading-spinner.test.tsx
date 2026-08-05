import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LoadingSpinner } from '@/components/feedback/loading-spinner'

describe('LoadingSpinner', () => {
  it('renders with the default label in a sr-only span', () => {
    render(<LoadingSpinner />)
    const status = screen.getByRole('status')
    expect(status).toBeInTheDocument()
    // Default label is visually hidden via sr-only
    expect(screen.getByText('Loading\u2026')).toBeInTheDocument()
  })

  it('uses a custom label when provided', () => {
    render(<LoadingSpinner label="Saving changes…" />)
    expect(screen.getByText('Saving changes…')).toBeInTheDocument()
  })

  it('the spinner svg/div is aria-hidden', () => {
    const { container } = render(<LoadingSpinner />)
    const spinner = container.querySelector('[aria-hidden="true"]')
    expect(spinner).not.toBeNull()
  })

  it('applies size variant classes', () => {
    const { container } = render(<LoadingSpinner size="lg" />)
    const spinner = container.querySelector('[aria-hidden="true"]')
    expect(spinner?.className).toContain('h-12')
  })

  it('applies additional className to the wrapper', () => {
    const { container } = render(<LoadingSpinner className="my-custom-class" />)
    expect(container.firstChild as HTMLElement).toHaveClass('my-custom-class')
  })
})
