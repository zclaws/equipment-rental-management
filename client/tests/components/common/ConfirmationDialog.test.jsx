import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'

import {
  render,
  screen,
  fireEvent,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import ConfirmationDialog from '../../../src/components/common/ConfirmationDialog'

// Simulate native dialog methods in jsdom.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function () {
    this.setAttribute('open', '')
  })

  HTMLDialogElement.prototype.close = vi.fn(function () {
    this.removeAttribute('open')
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

function renderDialog(overrides = {}) {
  const props = {
    title: 'Confirm action',
    message: 'Are you sure you want to continue?',
    onConfirm: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }

  const user = userEvent.setup()

  const result = render(
    <ConfirmationDialog {...props} />
  )

  return {
    ...result,
    ...props,
    user,
    dialog: screen.getByRole('dialog'),
  }
}

// =========================
// Initial rendering
// =========================

describe('ConfirmationDialog rendering', () => {
  it('renders the dialog title', () => {
    renderDialog()

    expect(screen.getByRole('heading', {
      name: 'Confirm action',
    })).toBeInTheDocument()
  })

  it('renders the confirmation message', () => {
    renderDialog()

    expect(screen.getByText(
      'Are you sure you want to continue?'
    )).toBeInTheDocument()
  })

  it('renders the default confirmation button', () => {
    renderDialog()

    expect(screen.getByRole('button', {
      name: 'Confirm',
    })).toBeInTheDocument()
  })

  it('renders a custom confirmation label', () => {
    renderDialog({
      confirmLabel: 'Deactivate customer',
    })

    expect(screen.getByRole('button', {
      name: 'Deactivate customer',
    })).toBeInTheDocument()
  })

  it('renders the cancel and close buttons', () => {
    renderDialog()

    expect(screen.getByRole('button', {
      name: 'Cancel',
    })).toBeInTheDocument()

    expect(screen.getByRole('button', {
      name: 'Close confirmation',
    })).toBeInTheDocument()
  })

  it('opens the native dialog on mount', () => {
    const { dialog } = renderDialog()

    expect(dialog).toHaveAttribute('open')

    expect(HTMLDialogElement.prototype.showModal)
      .toHaveBeenCalledTimes(1)
  })

  it('closes the native dialog on unmount', () => {
    const { unmount } = renderDialog()

    unmount()

    expect(HTMLDialogElement.prototype.close)
      .toHaveBeenCalledTimes(1)
  })
})

// =========================
// User interactions
// =========================

describe('ConfirmationDialog interactions', () => {
  it('calls onConfirm when confirmation is clicked', async () => {
    const {
      user,
      onConfirm,
      onClose,
    } = renderDialog()

    await user.click(screen.getByRole('button', {
      name: 'Confirm',
    }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('calls onClose when cancel is clicked', async () => {
    const {
      user,
      onConfirm,
      onClose,
    } = renderDialog()

    await user.click(screen.getByRole('button', {
      name: 'Cancel',
    }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('calls onClose when the close button is clicked', async () => {
    const {
      user,
      onClose,
    } = renderDialog()

    await user.click(screen.getByRole('button', {
      name: 'Close confirmation',
    }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('handles native dialog cancellation', () => {
    const {
      dialog,
      onClose,
    } = renderDialog()

    const event = new Event('cancel', {
      cancelable: true,
      bubbles: true,
    })

    fireEvent(dialog, event)

    expect(event.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

// =========================
// Submission states
// =========================

describe('ConfirmationDialog submission states', () => {
  it('enables all buttons when not submitting', () => {
    renderDialog()

    screen.getAllByRole('button').forEach(button => {
      expect(button).toBeEnabled()
    })
  })

  it('displays the processing label while submitting', () => {
    renderDialog({
      submitting: true,
    })

    expect(screen.getByRole('button', {
      name: 'Processing...',
    })).toBeInTheDocument()

    expect(screen.queryByRole('button', {
      name: 'Confirm',
    })).not.toBeInTheDocument()
  })

  it('disables all buttons while submitting', () => {
    renderDialog({
      submitting: true,
    })

    screen.getAllByRole('button').forEach(button => {
      expect(button).toBeDisabled()
    })
  })

  it('prevents button callbacks while submitting', async () => {
    const {
      user,
      onConfirm,
      onClose,
    } = renderDialog({
      submitting: true,
    })

    await user.click(screen.getByRole('button', {
      name: 'Processing...',
    }))

    await user.click(screen.getByRole('button', {
      name: 'Cancel',
    }))

    await user.click(screen.getByRole('button', {
      name: 'Close confirmation',
    }))

    expect(onConfirm).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('prevents native cancellation while submitting', () => {
    const {
      dialog,
      onClose,
    } = renderDialog({
      submitting: true,
    })

    const event = new Event('cancel', {
      cancelable: true,
      bubbles: true,
    })

    fireEvent(dialog, event)

    expect(event.defaultPrevented).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
  })
})

// =========================
// Error handling
// =========================

describe('ConfirmationDialog error handling', () => {
  it('does not display an error when none is provided', () => {
    renderDialog()

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument()
  })

  it('displays the provided operation error', () => {
    renderDialog({
      error: 'Unable to complete the operation.',
    })

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Unable to complete the operation.'
      )
  })

  it('allows retrying after an operation error', async () => {
    const {
      user,
      onConfirm,
    } = renderDialog({
      error: 'The operation failed. Please try again.',
    })

    const button = screen.getByRole('button', {
      name: 'Confirm',
    })

    expect(button).toBeEnabled()

    await user.click(button)

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})

// =========================
// Accessibility
// =========================

describe('ConfirmationDialog accessibility', () => {
  it('provides an accessible dialog name', () => {
    const { dialog } = renderDialog({
      title: 'Cancel rental',
    })

    expect(dialog).toHaveAccessibleName(
      'Cancel rental'
    )
  })

  it('provides an accessible close button label', () => {
    renderDialog()

    expect(screen.getByRole('button', {
      name: 'Close confirmation',
    })).toBeInTheDocument()
  })

  it('uses non-submit buttons for dialog actions', () => {
    renderDialog()

    screen.getAllByRole('button').forEach(button => {
      expect(button).toHaveAttribute('type', 'button')
    })
  })
})