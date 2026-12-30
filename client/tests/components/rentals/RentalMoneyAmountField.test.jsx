import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import RentalMoneyAmountField from '../../../src/components/rentals/dialogs/RentalMoneyAmountField'

function renderField(overrides = {}) {
  const props = {
    amount: '',
    maximumAmount: 100,
    onAmountChange: vi.fn(),
    ...overrides,
  }

  const user = userEvent.setup()

  render(<RentalMoneyAmountField {...props} />)

  return {
    user,
    ...props,
    input: screen.getByRole('textbox'),
    shortcut: screen.getByRole('button'),
  }
}

// =========================
// Initial rendering
// =========================

describe('RentalMoneyAmountField rendering', () => {
  it('renders the default payment label and shortcut', () => {
    renderField()

    expect(screen.getByLabelText(/payment amount/i))
      .toBeInTheDocument()

    expect(screen.getByRole('button', {
      name: 'Pay full balance',
    })).toBeInTheDocument()
  })

  it('renders custom refund labels', () => {
    renderField({
      label: 'Refund amount',
      shortcutLabel: 'Maximum refund',
    })

    expect(screen.getByLabelText(/refund amount/i))
      .toBeInTheDocument()

    expect(screen.getByRole('button', {
      name: 'Maximum refund',
    })).toBeInTheDocument()
  })

  it('displays the current amount', () => {
    const { input } = renderField({
      amount: '25.50',
    })

    expect(input).toHaveValue('25.50')
  })

  it('displays the maximum amount hint', () => {
    renderField()

    expect(screen.getByText(/maximum amount:/i))
      .toHaveTextContent('$100.00')
  })

  it('does not show an error for an empty amount', () => {
    const { input } = renderField()

    expect(input).toHaveAttribute('aria-invalid', 'false')

    expect(screen.queryByText(/enter an amount between/i))
      .not.toBeInTheDocument()
  })
})

// =========================
// Amount validation
// =========================

describe('RentalMoneyAmountField validation', () => {
  it.each([
    '0.01',
    '25',
    '25.50',
    '100.00',
  ])('accepts valid amount %s', (amount) => {
    const { input } = renderField({ amount })

    expect(input).toHaveAttribute('aria-invalid', 'false')

    expect(screen.queryByText(/enter an amount between/i))
      .not.toBeInTheDocument()
  })

  it.each([
    '0',
    '-10',
    '100.01',
    '10.999',
    'abc',
    '1e2',
  ])('displays a validation error for %s', (amount) => {
    const { input } = renderField({ amount })

    expect(input).toHaveAttribute('aria-invalid', 'true')

    expect(screen.getByText(/enter an amount between/i))
      .toBeInTheDocument()
  })
})

// =========================
// User interactions
// =========================

describe('RentalMoneyAmountField interactions', () => {
  it('calls onAmountChange when the user enters an amount', async () => {
    const {
      user,
      input,
      onAmountChange,
    } = renderField()

    await user.type(input, '5')

    expect(onAmountChange).toHaveBeenCalledWith('5')
  })

  it('selects the full outstanding balance', async () => {
    const {
      user,
      shortcut,
      onAmountChange,
    } = renderField({
      maximumAmount: 100,
    })

    await user.click(shortcut)

    expect(onAmountChange)
      .toHaveBeenCalledExactlyOnceWith('100.00')
  })

  it('preserves decimal precision in the maximum shortcut', async () => {
    const {
      user,
      shortcut,
      onAmountChange,
    } = renderField({
      maximumAmount: 25.5,
    })

    await user.click(shortcut)

    expect(onAmountChange)
      .toHaveBeenCalledExactlyOnceWith('25.50')
  })

  it('supports the minimum one-cent maximum amount', async () => {
    const {
      user,
      shortcut,
      onAmountChange,
    } = renderField({
      maximumAmount: 0.01,
    })

    await user.click(shortcut)

    expect(onAmountChange)
      .toHaveBeenCalledExactlyOnceWith('0.01')
  })

  it('selects the maximum refund amount', async () => {
    const {
      user,
      shortcut,
      onAmountChange,
    } = renderField({
      maximumAmount: 42.75,
      label: 'Refund amount',
      shortcutLabel: 'Maximum refund',
    })

    await user.click(shortcut)

    expect(onAmountChange)
      .toHaveBeenCalledExactlyOnceWith('42.75')
  })
})

// =========================
// Disabled states
// =========================

describe('RentalMoneyAmountField disabled states', () => {
  it('enables controls when a valid amount is available', () => {
    const { input, shortcut } = renderField()

    expect(input).toBeEnabled()
    expect(shortcut).toBeEnabled()
  })

  it('disables both controls when disabled is true', () => {
    const { input, shortcut } = renderField({
      disabled: true,
    })

    expect(input).toBeDisabled()
    expect(shortcut).toBeDisabled()
  })

  it('does not trigger callbacks while disabled', async () => {
    const {
      user,
      input,
      shortcut,
      onAmountChange,
    } = renderField({
      disabled: true,
    })

    await user.click(shortcut)
    await user.type(input, '50')

    expect(onAmountChange).not.toHaveBeenCalled()
  })

  it('disables controls when the maximum amount is zero', () => {
    const { input, shortcut } = renderField({
      maximumAmount: 0,
    })

    expect(input).toBeDisabled()
    expect(shortcut).toBeDisabled()

    expect(screen.getByText(
      'No amount is currently available.'
    )).toBeInTheDocument()
  })

  it.each([
    null,
    undefined,
    '',
    '100',
    true,
    false,
    NaN,
    Infinity,
    -10,
    10.999,
    Number.MAX_SAFE_INTEGER,
  ])('disables controls for an invalid maximum (%#)', (maximumAmount) => {
    const { input, shortcut } = renderField({
      maximumAmount,
    })

    expect(input).toBeDisabled()
    expect(shortcut).toBeDisabled()

    expect(screen.getByText(
      'Maximum amount is unavailable.'
    )).toBeInTheDocument()
  })

  it('does not display an input error when the maximum is unavailable', () => {
    const { input } = renderField({
      amount: '50',
      maximumAmount: null,
    })

    expect(input).toHaveAttribute('aria-invalid', 'false')

    expect(screen.queryByText(/enter an amount between/i))
      .not.toBeInTheDocument()
  })
})

// =========================
// Accessibility
// =========================

describe('RentalMoneyAmountField accessibility', () => {
  it('marks the amount input as required', () => {
    const { input } = renderField()

    expect(input).toBeRequired()
  })

  it('associates the input with its maximum amount hint', () => {
    const { input } = renderField()

    expect(input).toHaveAccessibleDescription(
      /maximum amount:/i
    )
  })

  it('associates invalid input with its validation message', () => {
    const { input } = renderField({
      amount: '150',
    })

    expect(input).toHaveAccessibleDescription(
      /enter an amount between/i
    )
  })

  it('uses decimal input mode', () => {
    const { input } = renderField()

    expect(input).toHaveAttribute('inputmode', 'decimal')
  })

  it('prevents the shortcut from submitting the form', () => {
    const { shortcut } = renderField()

    expect(shortcut).toHaveAttribute('type', 'button')
  })
})