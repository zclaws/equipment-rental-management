
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'

import {
  canCancelEntireRental,
  canCheckoutRentalItem,
  canReturnRentalItem,
  canCancelRentalItem,
  canRescheduleRentalItem,
  canReplaceRentalItem,
  canExtendRentalItem,
  isRentalItemSelectable,
  canRecordRentalPayment,
  getMaximumRefundAmount,
  canRecordRentalRefund,
} from '../../src/utils/rentalUtils'

function createRental(overrides = {}) {
  return {
    status: 'Active',
    eligibility: {
      canCheckout: true,
      canReschedule: true,
      canReplace: true,
      canExtend: true,
      canExtendOverdue: false,
    },
    ...overrides,
  }
}

function createItem(overrides = {}) {
  return {
    status: 'Reserved',
    displayStatus: 'Reserved',
    startDate: '2026-12-29',
    dueDate: '2026-12-31',
    isEquipmentActive: true,
    equipmentUnitStatus: 'Available',
    equipmentUnitCondition: 'Good',
    isOverdue: false,
    ...overrides,
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-29T17:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

// =========================
// Entire rental cancellation
// =========================

describe('canCancelEntireRental', () => {
  it.each([
    [['Reserved'], true],
    [['Reserved', 'Reserved'], true],
    [['Reserved', 'Cancelled'], true],
    [['Reserved', 'Active'], false],
    [['Reserved', 'Returned'], false],
    [['Cancelled'], false],
    [[], false],
  ])('checks cancellation for item statuses %j', (statuses, expected) => {
    const rental = createRental({
      rentalItems: statuses.map(status => ({ status })),
    })

    expect(canCancelEntireRental(rental)).toBe(expected)
  })

  it('rejects cancellation of an inactive rental', () => {
    expect(canCancelEntireRental(createRental({
      status: 'Completed',
      rentalItems: [{ status: 'Reserved' }],
    }))).toBe(false)
  })

  it('rejects a missing rental', () => {
    expect(canCancelEntireRental(null)).toBe(false)
  })
})

// =========================
// Checkout
// =========================

describe('canCheckoutRentalItem', () => {
  it.each([
    'Excellent',
    'Good',
    'Fair',
  ])('allows checkout in %s condition', (condition) => {
    expect(canCheckoutRentalItem(
      createItem({ equipmentUnitCondition: condition }),
      createRental()
    )).toBe(true)
  })

  it.each([
    { displayStatus: 'Expired' },
    { displayStatus: 'Borrowed' },
    { startDate: '2026-12-30' },
    { dueDate: '2026-12-28' },
    { isEquipmentActive: false },
    { equipmentUnitStatus: 'Rented' },
    { equipmentUnitCondition: 'Poor' },
    { equipmentUnitCondition: 'Damaged' },
  ])('rejects an ineligible item (%#)', (overrides) => {
    expect(canCheckoutRentalItem(
      createItem(overrides),
      createRental()
    )).toBe(false)
  })

  it('allows checkout on the due date', () => {
    expect(canCheckoutRentalItem(
      createItem({ dueDate: '2026-12-29' }),
      createRental()
    )).toBe(true)
  })

  it.each([
    { status: 'Completed' },
    { eligibility: { canCheckout: false } },
    { eligibility: undefined },
  ])('rejects an ineligible rental (%#)', (overrides) => {
    expect(canCheckoutRentalItem(
      createItem(),
      createRental(overrides)
    )).toBe(false)
  })
})

// =========================
// Return and cancellation
// =========================

describe('Return and cancellation actions', () => {
  it.each([
    ['Active', true, false],
    ['Reserved', false, true],
    ['Returned', false, false],
    ['Cancelled', false, false],
  ])('checks available actions for %s items', (status, canReturn, canCancel) => {
    const item = createItem({ status })
    const rental = createRental()

    expect(canReturnRentalItem(item, rental)).toBe(canReturn)
    expect(canCancelRentalItem(item, rental)).toBe(canCancel)
  })

  it('blocks actions on completed rentals', () => {
    const rental = createRental({ status: 'Completed' })

    expect(canReturnRentalItem(
      createItem({ status: 'Active' }), rental
    )).toBe(false)

    expect(canCancelRentalItem(
      createItem(), rental
    )).toBe(false)
  })

  it('allows returns despite borrowing restrictions', () => {
    expect(canReturnRentalItem(
      createItem({ status: 'Active' }),
      createRental({ eligibility: {} })
    )).toBe(true)
  })
})

// =========================
// Rescheduling and replacement
// =========================

describe('Rescheduling and replacement actions', () => {
  it('allows both actions for an eligible reservation', () => {
    const item = createItem()
    const rental = createRental()

    expect(canRescheduleRentalItem(item, rental)).toBe(true)
    expect(canReplaceRentalItem(item, rental)).toBe(true)
  })

  it('allows rescheduling but not replacing an expired reservation', () => {
    const item = createItem({
      status: 'Reserved',
      displayStatus: 'Expired',
    })

    const rental = createRental()

    expect(canRescheduleRentalItem(item, rental)).toBe(true)
    expect(canReplaceRentalItem(item, rental)).toBe(false)
  })

  it('blocks both actions when customer eligibility is missing', () => {
    const item = createItem()
    const rental = createRental({ eligibility: undefined })

    expect(canRescheduleRentalItem(item, rental)).toBe(false)
    expect(canReplaceRentalItem(item, rental)).toBe(false)
  })

  it('blocks both actions on completed rentals', () => {
    const item = createItem()
    const rental = createRental({ status: 'Completed' })

    expect(canRescheduleRentalItem(item, rental)).toBe(false)
    expect(canReplaceRentalItem(item, rental)).toBe(false)
  })
})

// =========================
// Extension
// =========================

describe('canExtendRentalItem', () => {
  it.each([
    [false, true, false, true],
    [false, false, true, false],
    [true, true, false, false],
    [true, false, true, true],
    [true, false, false, false],
  ])('checks regular and overdue extension eligibility (%#)', (
    isOverdue,
    canExtend,
    canExtendOverdue,
    expected
  ) => {
    const item = createItem({
      status: 'Active',
      isOverdue,
    })

    const rental = createRental({
      eligibility: {
        canExtend,
        canExtendOverdue,
      },
    })

    expect(canExtendRentalItem(item, rental)).toBe(expected)
  })

  it('rejects extensions for reserved items', () => {
    expect(canExtendRentalItem(
      createItem(), createRental()
    )).toBe(false)
  })

  it('rejects extensions on completed rentals', () => {
    expect(canExtendRentalItem(
      createItem({ status: 'Active' }),
      createRental({ status: 'Completed' })
    )).toBe(false)
  })
})

// =========================
// Item selection
// =========================

describe('isRentalItemSelectable', () => {
  it.each([
    ['Reserved', 'Reserved', true],
    ['Reserved', 'Expired', true],
    ['Active', 'Borrowed', true],
    ['Active', 'Overdue', true],
    ['Returned', 'Returned', false],
    ['Cancelled', 'Cancelled', false],
  ])('checks selection for %s / %s', (status, displayStatus, expected) => {
    expect(isRentalItemSelectable(
      createItem({ status, displayStatus }),
      createRental()
    )).toBe(expected)
  })

  it('rejects selection on completed rentals', () => {
    expect(isRentalItemSelectable(
      createItem(),
      createRental({ status: 'Completed' })
    )).toBe(false)
  })
})

// =========================
// Payment and refund actions
// =========================

describe('canRecordRentalPayment', () => {
  it.each([
    [50, true],
    [0.01, true],
    [0, false],
    [-10, false],
    [undefined, false],
    [null, false],
    ['50', false],
    ['', false],
    [true, false],
    [false, false],
    [NaN, false],
    [Infinity, false],
    [-Infinity, false],
    [10.999, false],
    [Number.MAX_SAFE_INTEGER, false],
  ])('checks payment availability for balance %s', (balance, expected) => {
    expect(canRecordRentalPayment({
      financialSummary: {
        outstandingBalance: balance,
      },
    })).toBe(expected)
  })

  it('returns false for a missing rental', () => {
    expect(canRecordRentalPayment(null)).toBe(false)
  })

  it('returns false for a missing financial summary', () => {
    expect(canRecordRentalPayment({})).toBe(false)
  })

  it.each([
    'Active',
    'Completed',
    'Cancelled',
  ])('allows outstanding payments on %s rentals', (status) => {
    expect(canRecordRentalPayment(createRental({
      status,
      financialSummary: {
        outstandingBalance: 50,
      },
    }))).toBe(true)
  })
})

describe('Refund availability', () => {
  it.each([
    [50, 100, 50],
    [100, 30, 30],
    [0, 100, 0],
    [100, 0, 0],
    [-10, 100, 0],
    [undefined, 100, 0],
    [50, 50, 50],
    [0.01, 100, 0.01],
    [100, 0.01, 0.01],
  ])('limits refund due %s to refundable payment %s', (
    refundDue,
    remainingRefundableAmount,
    expected
  ) => {
    const rental = {
      financialSummary: { refundDue },
    }

    const payment = {
      remainingRefundableAmount,
    }

    expect(getMaximumRefundAmount(rental, payment))
      .toBe(expected)

    expect(canRecordRentalRefund(rental, payment))
      .toBe(expected > 0)
  })

  const invalidAmounts = [
    null,
    undefined,
    '',
    '100',
    true,
    false,
    NaN,
    Infinity,
    -Infinity,
    -10,
    10.999,
    Number.MAX_SAFE_INTEGER,
  ]

  it.each(invalidAmounts)(
    'rejects invalid rental refund due %s',
    (refundDue) => {
      const rental = {
        financialSummary: { refundDue },
      }

      const payment = {
        remainingRefundableAmount: 100,
      }

      expect(getMaximumRefundAmount(rental, payment))
        .toBe(0)

      expect(canRecordRentalRefund(rental, payment))
        .toBe(false)
    }
  )

  it.each(invalidAmounts)(
    'rejects invalid remaining refundable amount %s',
    (remainingRefundableAmount) => {
      const rental = {
        financialSummary: {
          refundDue: 100,
        },
      }

      const payment = {
        remainingRefundableAmount,
      }

      expect(getMaximumRefundAmount(rental, payment))
        .toBe(0)

      expect(canRecordRentalRefund(rental, payment))
        .toBe(false)
    }
  )

  it('handles missing rental and payment information', () => {
    expect(getMaximumRefundAmount(null, null)).toBe(0)
    expect(canRecordRentalRefund(null, null)).toBe(false)
  })

  it('rejects a missing financial summary', () => {
    const payment = {
      remainingRefundableAmount: 100,
    }

    expect(getMaximumRefundAmount({}, payment)).toBe(0)
    expect(canRecordRentalRefund({}, payment)).toBe(false)
  })

  it('rejects a missing payment', () => {
    const rental = {
      financialSummary: {
        refundDue: 100,
      },
    }

    expect(getMaximumRefundAmount(rental, null)).toBe(0)
    expect(canRecordRentalRefund(rental, null)).toBe(false)
  })

  it.each([
    'Active',
    'Completed',
    'Cancelled',
  ])('allows eligible refunds on %s rentals', (status) => {
    const rental = createRental({
      status,
      financialSummary: {
        refundDue: 50,
      },
    })

    const payment = {
      remainingRefundableAmount: 100,
    }

    expect(getMaximumRefundAmount(rental, payment))
      .toBe(50)

    expect(canRecordRentalRefund(rental, payment))
      .toBe(true)
  })
})