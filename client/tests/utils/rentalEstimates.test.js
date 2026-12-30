
import { describe, it, expect } from 'vitest'

import {
  calculateExtensionEstimate,
  calculateCancellationEstimate,
  moneyToCents,
  isValidPaymentAmount,
  calculatePaymentEstimate,
  calculateRefundEstimate,
  isValidLateFeeMultiplier,
} from '../../src/utils/rentalUtils'
// =========================
// Extension estimates
// =========================

describe('calculateExtensionEstimate', () => {
  it('calculates a regular extension without overdue fees', () => {
    const item = {
      dueDate: '2026-12-31',
      dailyPrice: 20,
      lateFeeMultiplier: 1.5,
      cost: {
        currentLateFee: 0,
        totalCost: 60,
      },
    }

    expect(calculateExtensionEstimate(
      item,
      '2027-01-03',
      '2026-12-29'
    )).toEqual({
      additionalDays: 3,
      overdueDays: 0,
      historicalOverdueDays: 0,
      additionalBaseCost: 60,
      newLateSurcharge: 0,
      currentLateFee: 0,
      currentTotal: 60,
      costDifference: 60,
      estimatedTotal: 120,
    })
  })

  it('recalculates overdue fees when extending an overdue rental', () => {
    const item = {
      dueDate: '2026-12-26',
      dailyPrice: 20,
      lateFeeMultiplier: 1.5,
      cost: {
        currentLateFee: 90,
        totalCost: 150,
      },
    }

    expect(calculateExtensionEstimate(
      item,
      '2026-12-31',
      '2026-12-29'
    )).toEqual({
      additionalDays: 5,
      overdueDays: 3,
      historicalOverdueDays: 2,
      additionalBaseCost: 100,
      newLateSurcharge: 20,
      currentLateFee: 90,
      currentTotal: 150,
      costDifference: 30,
      estimatedTotal: 180,
    })
  })

  it('does not apply a historical surcharge on the first overdue day', () => {
    const item = {
      dueDate: '2026-12-28',
      dailyPrice: 20,
      lateFeeMultiplier: 1.5,
      cost: {
        currentLateFee: 30,
        totalCost: 90,
      },
    }

    const result = calculateExtensionEstimate(
      item,
      '2026-12-31',
      '2026-12-29'
    )

    expect(result.overdueDays).toBe(1)
    expect(result.historicalOverdueDays).toBe(0)
    expect(result.newLateSurcharge).toBe(0)
    expect(result.estimatedTotal).toBe(120)
  })

  it('calculates the current late fee when only the late fee is missing', () => {
    const item = {
      dueDate: '2026-12-27',
      dailyPrice: 20,
      lateFeeMultiplier: 1.5,
      cost: {
        totalCost: 120,
      },
    }

    const result = calculateExtensionEstimate(
      item,
      '2026-12-31',
      '2026-12-29'
    )

    expect(result.currentLateFee).toBe(60)
    expect(result.additionalBaseCost).toBe(80)
    expect(result.newLateSurcharge).toBe(10)
    expect(result.currentTotal).toBe(120)
    expect(result.costDifference).toBe(30)
    expect(result.estimatedTotal).toBe(150)
  })
})

// =========================
// Cancellation estimates
// =========================

describe('calculateCancellationEstimate', () => {
  it('reduces the outstanding balance after cancellation', () => {
    const rental = {
      financialSummary: {
        totalCost: 150,
        netPayments: 50,
      },
    }

    const items = [
      { cost: { totalCost: 40 } },
    ]

    expect(calculateCancellationEstimate(rental, items))
      .toEqual({
        currentTotal: 150,
        cancelledCost: 40,
        updatedTotal: 110,
        netPayments: 50,
        outstandingBalance: 60,
        refundDue: 0,
      })
  })

  it('calculates a refund when payments exceed the updated total', () => {
    const rental = {
      financialSummary: {
        totalCost: 150,
        netPayments: 120,
      },
    }

    const items = [
      { cost: { totalCost: 40 } },
      { cost: { totalCost: 20 } },
    ]

    expect(calculateCancellationEstimate(rental, items))
      .toEqual({
        currentTotal: 150,
        cancelledCost: 60,
        updatedTotal: 90,
        netPayments: 120,
        outstandingBalance: 0,
        refundDue: 30,
      })
  })

  it('calculates a full refund when all charges are cancelled', () => {
    const rental = {
      financialSummary: {
        totalCost: 100,
        netPayments: 100,
      },
    }

    const result = calculateCancellationEstimate(
      rental,
      [{ cost: { totalCost: 100 } }]
    )

    expect(result.updatedTotal).toBe(0)
    expect(result.outstandingBalance).toBe(0)
    expect(result.refundDue).toBe(100)
  })

  it('uses top-level rental values when financial summary is missing', () => {
    const rental = {
      totalCost: 100,
      netPayments: 20,
    }

    const result = calculateCancellationEstimate(
      rental,
      [{ cost: { totalCost: 30 } }]
    )

    expect(result.updatedTotal).toBe(70)
    expect(result.outstandingBalance).toBe(50)
  })

  it('rejects cancelled costs exceeding the current rental total', () => {
    const rental = {
      totalCost: 20,
      netPayments: 0,
    }

    const result = calculateCancellationEstimate(
      rental,
      [{ cost: { totalCost: 30 } }]
    )

    expect(result).toBeNull()
  })
})

// =========================
// Money conversion
// =========================

describe('moneyToCents', () => {
  it.each([
    [0, 0],
    [0.01, 1],
    [19.99, 1999],
    ['12.50', 1250],
    [null, 0],
    [undefined, 0],
  ])('converts %s to integer cents', (value, expected) => {
    expect(moneyToCents(value)).toBe(expected)
  })
})

// =========================
// Payment amount validation
// =========================

describe('isValidPaymentAmount', () => {
  it.each([
    ['0.01', true],
    ['1', true],
    ['1.5', true],
    ['1.50', true],
    ['100.00', true],
    [' 20.00 ', true],
    ['0', false],
    ['0.00', false],
    ['-1', false],
    ['100.01', false],
    ['1.001', false],
    ['abc', false],
    ['', false],
    ['1e2', false],
    ['1,000', false],
    ['Infinity', false],
    ['.50', false],
    ['10.', false],
    ['90071992547409.92', false],
  ])('validates payment amount %s', (value, expected) => {
    expect(isValidPaymentAmount(value, 100)).toBe(expected)
  })

  it('rejects amounts when no payment is due', () => {
    expect(isValidPaymentAmount('0.01', 0)).toBe(false)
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
    -Infinity,
    -100,
    100.001,
    Number.MAX_SAFE_INTEGER,
  ])('rejects an invalid maximum payment amount %s', (maximum) => {
    expect(isValidPaymentAmount('10', maximum))
      .toBe(false)
  })

  it('rejects a positive payment when the maximum is zero', () => {
    expect(isValidPaymentAmount('0.01', 0))
      .toBe(false)
  })

  it('accepts a payment equal to the maximum amount', () => {
    expect(isValidPaymentAmount('19.99', 19.99))
      .toBe(true)
  })

  it('rejects a payment exceeding the maximum by one cent', () => {
    expect(isValidPaymentAmount('20.00', 19.99))
      .toBe(false)
  })

  it('accepts the smallest positive monetary amount', () => {
    expect(isValidPaymentAmount('0.01', 0.01))
      .toBe(true)
  })

  it('allows a payment exceeding the daily equipment price limit', () => {
    expect(isValidPaymentAmount('100000000', 100000000))
      .toBe(true)
  })

  it.each([
    null,
    undefined,
    true,
    false,
    [],
    [10],
    ['10.00'],
    {},
    { amount: 10 },
    NaN,
    Infinity,
    -Infinity,
  ])('rejects invalid input types (%#)', (value) => {
    expect(isValidPaymentAmount(value, 100)).toBe(false)
  })

  it.each([
    [0.01, true],
    [50, true],
    [100, true],
    [100.01, false],
    [10.999, false],
    [0, false],
    [-10, false],
  ])('validates numeric payment amount %s', (amount, expected) => {
    expect(isValidPaymentAmount(amount, 100)).toBe(expected)
  })
})

// =========================
// Payment estimates
// =========================

describe('calculatePaymentEstimate', () => {
  it.each([
    [100, 0, 0, 100, 'Unpaid'],
    [100, 0, 40, 60, 'PartiallyPaid'],
    [100, 40, 60, 0, 'Paid'],
    [100, 80, 30, 0, 'Overpaid'],
    [0, 0, 0, 0, 'NotRequired'],
  ])('calculates the updated payment status (%#)', (
    totalCost,
    netPayments,
    amount,
    expectedBalance,
    expectedStatus
  ) => {
    const rental = {
      financialSummary: {
        totalCost,
        netPayments,
      },
    }

    const result = calculatePaymentEstimate(rental, amount)

    expect(result.updatedNetPayments)
      .toBe(netPayments + amount)

    expect(result.remainingBalance).toBe(expectedBalance)
    expect(result.paymentStatus).toBe(expectedStatus)
  })

  it('avoids floating-point errors in payment estimates', () => {
    const rental = {
      financialSummary: {
        totalCost: 0.3,
        netPayments: 0.1,
      },
    }

    expect(calculatePaymentEstimate(rental, '0.20'))
      .toEqual({
        totalCost: 0.3,
        currentNetPayments: 0.1,
        paymentAmount: 0.2,
        updatedNetPayments: 0.3,
        remainingBalance: 0,
        paymentStatus: 'Paid',
      })
  })

  it.each([
    null,
    undefined,
    '',
    ' ',
    true,
    false,
    [],
    [10],
    {},
    NaN,
    Infinity,
    -Infinity,
    -10,
    '-10.00',
    10.999,
    '10.999',
    'abc',
    '1e2',
    '1,000',
    '.50',
    '10.',
    '90071992547409.92',
  ])('rejects invalid estimate amount (%#)', (amount) => {
    const rental = {
      financialSummary: {
        totalCost: 100,
        netPayments: 20,
      },
    }

    expect(calculatePaymentEstimate(rental, amount))
      .toBeNull()
  })

  it.each([
    null,
    undefined,
    {},
    { financialSummary: null },
    { financialSummary: {} },
    { financialSummary: { totalCost: 100 } },
    { financialSummary: { netPayments: 20 } },
  ])('rejects missing financial information (%#)', (rental) => {
    expect(calculatePaymentEstimate(rental, 10))
      .toBeNull()
  })

  const invalidFinancialAmounts = [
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

  it.each(invalidFinancialAmounts)(
    'rejects invalid total cost (%#)',
    (totalCost) => {
      const rental = {
        financialSummary: {
          totalCost,
          netPayments: 20,
        },
      }

      expect(calculatePaymentEstimate(rental, 10))
        .toBeNull()
    }
  )

  it.each(invalidFinancialAmounts)(
    'rejects invalid net payments (%#)',
    (netPayments) => {
      const rental = {
        financialSummary: {
          totalCost: 100,
          netPayments,
        },
      }

      expect(calculatePaymentEstimate(rental, 10))
        .toBeNull()
    }
  )

  it('rejects unsafe updated net payment calculations', () => {
    const rental = {
      financialSummary: {
        totalCost: 80000000000000,
        netPayments: 80000000000000,
      },
    }

    expect(calculatePaymentEstimate(
      rental,
      20000000000000
    )).toBeNull()
  })

  it('calculates a one-cent payment correctly', () => {
    const rental = {
      financialSummary: {
        totalCost: 0.01,
        netPayments: 0,
      },
    }

    expect(calculatePaymentEstimate(rental, '0.01'))
      .toEqual({
        totalCost: 0.01,
        currentNetPayments: 0,
        paymentAmount: 0.01,
        updatedNetPayments: 0.01,
        remainingBalance: 0,
        paymentStatus: 'Paid',
      })
  })

  it('accepts a valid amount with surrounding whitespace', () => {
    const rental = {
      financialSummary: {
        totalCost: 100,
        netPayments: 20,
      },
    }

    expect(calculatePaymentEstimate(rental, ' 30.00 '))
      .toEqual({
        totalCost: 100,
        currentNetPayments: 20,
        paymentAmount: 30,
        updatedNetPayments: 50,
        remainingBalance: 50,
        paymentStatus: 'PartiallyPaid',
      })
  })
})

// =========================
// Refund estimates
// =========================

describe('calculateRefundEstimate', () => {
  const rental = {
    financialSummary: {
      totalCost: 100,
      netPayments: 150,
      totalRefunds: 20,
    },
  }

  const payment = {
    totalRefunded: 20,
    remainingRefundableAmount: 150,
  }

  function createRefundFixture(
    summaryOverrides = {},
    paymentOverrides = {}
  ) {
    return {
      rental: {
        financialSummary: {
          totalCost: 100,
          netPayments: 150,
          totalRefunds: 20,
          ...summaryOverrides,
        },
      },
      payment: {
        totalRefunded: 20,
        remainingRefundableAmount: 100,
        ...paymentOverrides,
      },
    }
  }

  it('calculates a partial refund', () => {
    expect(calculateRefundEstimate(
      rental,
      payment,
      20
    )).toEqual({
      refundAmount: 20,
      updatedNetPayments: 130,
      updatedTotalRefunds: 40,
      updatedPaymentRefunded: 40,
      remainingPaymentRefundable: 130,
      remainingRefundDue: 30,
      outstandingBalance: 0,
      paymentStatus: 'Overpaid',
    })
  })

  it('clears the refund due when the full excess is refunded', () => {
    const result = calculateRefundEstimate(
      rental,
      payment,
      50
    )

    expect(result.updatedNetPayments).toBe(100)
    expect(result.remainingRefundDue).toBe(0)
    expect(result.outstandingBalance).toBe(0)
    expect(result.paymentStatus).toBe('Paid')
  })

  it('returns NotRequired when all payments are refunded on a zero-cost rental', () => {
    const result = calculateRefundEstimate(
      {
        financialSummary: {
          totalCost: 0,
          netPayments: 50,
          totalRefunds: 0,
        },
      },
      {
        totalRefunded: 0,
        remainingRefundableAmount: 50,
      },
      50
    )

    expect(result.updatedNetPayments).toBe(0)
    expect(result.remainingRefundDue).toBe(0)
    expect(result.remainingPaymentRefundable).toBe(0)
    expect(result.paymentStatus).toBe('NotRequired')
  })

  it('calculates refund amounts accurately using integer cents', () => {
    const result = calculateRefundEstimate(
      {
        financialSummary: {
          totalCost: 0.1,
          netPayments: 0.3,
          totalRefunds: 0.1,
        },
      },
      {
        totalRefunded: 0.1,
        remainingRefundableAmount: 0.3,
      },
      '0.20'
    )

    expect(result.updatedNetPayments).toBe(0.1)
    expect(result.updatedTotalRefunds).toBe(0.3)
    expect(result.remainingPaymentRefundable).toBe(0.1)
    expect(result.remainingRefundDue).toBe(0)
    expect(result.paymentStatus).toBe('Paid')
  })

  it.each([
    null,
    undefined,
    '',
    ' ',
    true,
    false,
    [],
    [10],
    {},
    NaN,
    Infinity,
    -Infinity,
    0,
    '0.00',
    -10,
    '-10.00',
    10.999,
    '10.999',
    'abc',
    '1e2',
    '1,000',
    '.50',
    '10.',
    '90071992547409.92',
  ])('rejects invalid refund amount (%#)', (amount) => {
    const { rental, payment } = createRefundFixture()

    expect(calculateRefundEstimate(
      rental,
      payment,
      amount
    )).toBeNull()
  })

  it.each([
    null,
    undefined,
    {},
    { financialSummary: null },
    { financialSummary: {} },
    {
      financialSummary: {
        totalCost: 100,
        netPayments: 150,
      },
    },
  ])('rejects missing rental financial information (%#)', (rental) => {
    const { payment } = createRefundFixture()

    expect(calculateRefundEstimate(
      rental,
      payment,
      10
    )).toBeNull()
  })

  it.each([
    null,
    undefined,
    {},
    { totalRefunded: 20 },
    { remainingRefundableAmount: 100 },
  ])('rejects missing payment information (%#)', (payment) => {
    const { rental } = createRefundFixture()

    expect(calculateRefundEstimate(
      rental,
      payment,
      10
    )).toBeNull()
  })

  const invalidRefundFinancialAmounts = [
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

  describe.each([
    'totalCost',
    'netPayments',
    'totalRefunds',
  ])('invalid financial summary field: %s', (field) => {
    it.each(invalidRefundFinancialAmounts)(
      'rejects invalid value (%#)',
      (value) => {
        const { rental, payment } = createRefundFixture({
          [field]: value,
        })

        expect(calculateRefundEstimate(
          rental,
          payment,
          10
        )).toBeNull()
      }
    )
  })

  describe.each([
    'totalRefunded',
    'remainingRefundableAmount',
  ])('invalid payment field: %s', (field) => {
    it.each(invalidRefundFinancialAmounts)(
      'rejects invalid value (%#)',
      (value) => {
        const { rental, payment } = createRefundFixture(
          {},
          { [field]: value }
        )

        expect(calculateRefundEstimate(
          rental,
          payment,
          10
        )).toBeNull()
      }
    )
  })

  it('rejects a refund exceeding the rental refund due by one cent', () => {
    const { rental, payment } = createRefundFixture()

    expect(calculateRefundEstimate(
      rental,
      payment,
      '50.01'
    )).toBeNull()
  })

  it('rejects a refund exceeding the remaining payment amount by one cent', () => {
    const { rental, payment } = createRefundFixture(
      {},
      { remainingRefundableAmount: 20 }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      '20.01'
    )).toBeNull()
  })

  it('rejects a refund when no rental refund is due', () => {
    const { rental, payment } = createRefundFixture({
      netPayments: 100,
    })

    expect(calculateRefundEstimate(
      rental,
      payment,
      10
    )).toBeNull()
  })

  it('rejects a refund on an underpaid rental', () => {
    const { rental, payment } = createRefundFixture(
      { netPayments: 80 },
      { remainingRefundableAmount: 50 }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      10
    )).toBeNull()
  })

  it('rejects a refund on a fully refunded payment', () => {
    const { rental, payment } = createRefundFixture(
      {},
      { remainingRefundableAmount: 0 }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      0.01
    )).toBeNull()
  })

  it('rejects payment refunds exceeding total rental refunds', () => {
    const { rental, payment } = createRefundFixture(
      { totalRefunds: 20 },
      { totalRefunded: 30 }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      10
    )).toBeNull()
  })

  it('rejects remaining refundable amounts exceeding rental net payments', () => {
    const { rental, payment } = createRefundFixture(
      {},
      { remainingRefundableAmount: 160 }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      10
    )).toBeNull()
  })

  it('rejects unsafe updated total refund calculations', () => {
    const { rental, payment } = createRefundFixture(
      {
        totalCost: 0,
        netPayments: 20000000000000,
        totalRefunds: 80000000000000,
      },
      {
        totalRefunded: 0,
        remainingRefundableAmount: 20000000000000,
      }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      20000000000000
    )).toBeNull()
  })

  it('calculates a one-cent refund correctly', () => {
    const { rental, payment } = createRefundFixture(
      {
        totalCost: 0,
        netPayments: 0.01,
        totalRefunds: 0,
      },
      {
        totalRefunded: 0,
        remainingRefundableAmount: 0.01,
      }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      '0.01'
    )).toEqual({
      refundAmount: 0.01,
      updatedNetPayments: 0,
      updatedTotalRefunds: 0.01,
      updatedPaymentRefunded: 0.01,
      remainingPaymentRefundable: 0,
      remainingRefundDue: 0,
      outstandingBalance: 0,
      paymentStatus: 'NotRequired',
    })
  })

  it('allows refunding the entire remaining payment while rental refund is still due', () => {
    const { rental, payment } = createRefundFixture(
      {},
      { remainingRefundableAmount: 30 }
    )

    expect(calculateRefundEstimate(
      rental,
      payment,
      30
    )).toEqual({
      refundAmount: 30,
      updatedNetPayments: 120,
      updatedTotalRefunds: 50,
      updatedPaymentRefunded: 50,
      remainingPaymentRefundable: 0,
      remainingRefundDue: 20,
      outstandingBalance: 0,
      paymentStatus: 'Overpaid',
    })
  })

  it('accepts a valid refund amount with surrounding whitespace', () => {
    const { rental, payment } = createRefundFixture()

    expect(calculateRefundEstimate(
      rental,
      payment,
      ' 20.00 '
    )).toEqual({
      refundAmount: 20,
      updatedNetPayments: 130,
      updatedTotalRefunds: 40,
      updatedPaymentRefunded: 40,
      remainingPaymentRefundable: 80,
      remainingRefundDue: 30,
      outstandingBalance: 0,
      paymentStatus: 'Overpaid',
    })
  })
})

describe('calculateExtensionEstimate invalid dates', () => {
  const item = {
    dueDate: '2026-12-31',
    dailyPrice: 20,
    lateFeeMultiplier: 1.5,
    cost: {
      currentLateFee: 0,
      totalCost: 60,
    },
  }

  it.each([
    'invalid-date',
    '2027-02-30',
    '',
    null,
    '2026-12-31',
    '2026-12-30',
  ])('rejects invalid extension date %s', (newDueDate) => {
    expect(calculateExtensionEstimate(
      item,
      newDueDate,
      '2026-12-29'
    )).toBeNull()
  })

  it('rejects an invalid current due date', () => {
    expect(calculateExtensionEstimate(
      { ...item, dueDate: 'invalid-date' },
      '2027-01-03',
      '2026-12-29'
    )).toBeNull()
  })

  it('rejects an invalid business date', () => {
    expect(calculateExtensionEstimate(
      item,
      '2027-01-03',
      'invalid-date'
    )).toBeNull()
  })

  it('rejects a new due date before today', () => {
    expect(calculateExtensionEstimate(
      item,
      '2027-01-02',
      '2027-01-03'
    )).toBeNull()
  })
})

// =========================
// Late fee multiplier validation
// =========================

describe('isValidLateFeeMultiplier', () => {
  it.each([
    1,
    1.01,
    1.25,
    1.5,
    2,
    10,
    999.99,
  ])('accepts valid late fee multiplier %s', (value) => {
    expect(isValidLateFeeMultiplier(value)).toBe(true)
  })

  it.each([
    null,
    undefined,
    '',
    '1.50',
    true,
    false,
    NaN,
    Infinity,
    -Infinity,
    -1,
    0,
    0.99,
    1.001,
    1.555,
    1000,
    999.999,
  ])('rejects invalid late fee multiplier %s', (value) => {
    expect(isValidLateFeeMultiplier(value)).toBe(false)
  })
})

// =========================
// Extension financial validation
// =========================

describe('calculateExtensionEstimate financial validation', () => {
  const item = {
    dueDate: '2026-12-31',
    dailyPrice: 20,
    lateFeeMultiplier: 1.5,
    cost: {
      currentLateFee: 0,
      totalCost: 60,
    },
  }

  function calculate(overrides = {}) {
    return calculateExtensionEstimate(
      { ...item, ...overrides },
      '2027-01-03',
      '2026-12-29'
    )
  }

  it.each([
    null,
    undefined,
    '',
    '20.00',
    true,
    NaN,
    Infinity,
    -1,
    20.001,
    100000000,
  ])('rejects invalid daily price %s', (dailyPrice) => {
    expect(calculate({ dailyPrice })).toBeNull()
  })

  it.each([
    null,
    undefined,
    '1.50',
    NaN,
    Infinity,
    0.99,
    1.555,
    1000,
  ])('rejects invalid late fee multiplier %s', (lateFeeMultiplier) => {
    expect(calculate({ lateFeeMultiplier })).toBeNull()
  })

  it.each([
    null,
    undefined,
    '',
    '60.00',
    true,
    NaN,
    Infinity,
    -60,
    60.001,
    Number.MAX_SAFE_INTEGER,
  ])('rejects invalid current item total %s', (totalCost) => {
    expect(calculate({
      cost: {
        currentLateFee: 0,
        totalCost,
      },
    })).toBeNull()
  })

  it.each([
    '',
    '0.00',
    true,
    NaN,
    Infinity,
    -1,
    0.001,
    Number.MAX_SAFE_INTEGER,
  ])('rejects invalid current late fee %s', (currentLateFee) => {
    expect(calculate({
      cost: {
        currentLateFee,
        totalCost: 60,
      },
    })).toBeNull()
  })

  it('rejects missing cost information', () => {
    expect(calculate({ cost: undefined })).toBeNull()
  })

  it('rejects a missing rental item', () => {
    expect(calculateExtensionEstimate(
      null,
      '2027-01-03',
      '2026-12-29'
    )).toBeNull()
  })

  it('rejects a current late fee exceeding the current total', () => {
    expect(calculate({
      cost: {
        currentLateFee: 70,
        totalCost: 60,
      },
    })).toBeNull()
  })

  it('supports a zero-cost rental extension', () => {
    const result = calculate({
      dailyPrice: 0,
      cost: {
        currentLateFee: 0,
        totalCost: 0,
      },
    })

    expect(result.additionalBaseCost).toBe(0)
    expect(result.costDifference).toBe(0)
    expect(result.estimatedTotal).toBe(0)
  })

  it('rejects an unsafe additional base cost', () => {
    expect(calculateExtensionEstimate(
      {
        ...item,
        dailyPrice: 99999999.99,
      },
      '9999-12-31',
      '2026-12-29'
    )).toBeNull()
  })

  it('rejects an unsafe estimated total', () => {
    expect(calculate({
      cost: {
        currentLateFee: 0,
        totalCost: 90071992547400,
      },
    })).toBeNull()
  })
})

// =========================
// Extension monetary accuracy
// =========================

describe('calculateExtensionEstimate monetary accuracy', () => {
  it('rounds a half-cent current late fee away from zero', () => {
    const result = calculateExtensionEstimate(
      {
        dueDate: '2026-12-28',
        dailyPrice: 19.99,
        lateFeeMultiplier: 1.5,
        cost: {
          totalCost: 89.96,
        },
      },
      '2026-12-31',
      '2026-12-29'
    )

    expect(result.currentLateFee).toBe(29.99)
    expect(result.additionalBaseCost).toBe(59.97)
    expect(result.costDifference).toBe(29.98)
    expect(result.estimatedTotal).toBe(119.94)
  })

  it('rounds a half-cent historical surcharge away from zero', () => {
    const result = calculateExtensionEstimate(
      {
        dueDate: '2026-12-27',
        dailyPrice: 19.99,
        lateFeeMultiplier: 1.5,
        cost: {
          currentLateFee: 59.97,
          totalCost: 119.94,
        },
      },
      '2026-12-31',
      '2026-12-29'
    )

    expect(result.historicalOverdueDays).toBe(1)
    expect(result.newLateSurcharge).toBe(10)
    expect(result.additionalBaseCost).toBe(79.96)
    expect(result.costDifference).toBe(29.99)
    expect(result.estimatedTotal).toBe(149.93)
  })

  it('rounds a fractional cent on a very small daily price', () => {
    const result = calculateExtensionEstimate(
      {
        dueDate: '2026-12-28',
        dailyPrice: 0.01,
        lateFeeMultiplier: 1.5,
        cost: {
          totalCost: 0.05,
        },
      },
      '2026-12-29',
      '2026-12-29'
    )

    expect(result.currentLateFee).toBe(0.02)
    expect(result.additionalBaseCost).toBe(0.01)
    expect(result.costDifference).toBe(-0.01)
    expect(result.estimatedTotal).toBe(0.04)
  })

  it('supports a negative extension cost difference', () => {
    const result = calculateExtensionEstimate(
      {
        dueDate: '2026-12-28',
        dailyPrice: 20,
        lateFeeMultiplier: 1.5,
        cost: {
          currentLateFee: 30,
          totalCost: 90,
        },
      },
      '2026-12-29',
      '2026-12-29'
    )

    expect(result.additionalBaseCost).toBe(20)
    expect(result.newLateSurcharge).toBe(0)
    expect(result.costDifference).toBe(-10)
    expect(result.estimatedTotal).toBe(80)
  })

  it('supports a multiplier of one without a historical surcharge', () => {
    const result = calculateExtensionEstimate(
      {
        dueDate: '2026-12-27',
        dailyPrice: 20,
        lateFeeMultiplier: 1,
        cost: {
          currentLateFee: 40,
          totalCost: 100,
        },
      },
      '2026-12-31',
      '2026-12-29'
    )

    expect(result.newLateSurcharge).toBe(0)
    expect(result.costDifference).toBe(40)
    expect(result.estimatedTotal).toBe(140)
  })

  it('preserves previous historical surcharges in the current total', () => {
    const result = calculateExtensionEstimate(
      {
        dueDate: '2026-12-28',
        dailyPrice: 20,
        lateFeeMultiplier: 1.5,
        cost: {
          currentLateFee: 30,
          totalCost: 110,
          extensionLateSurcharge: 20,
        },
      },
      '2026-12-31',
      '2026-12-29'
    )

    expect(result.costDifference).toBe(30)
    expect(result.estimatedTotal).toBe(140)
  })
})

// =========================
// Cancellation financial validation
// =========================

describe('calculateCancellationEstimate financial validation', () => {
  const rental = {
    financialSummary: {
      totalCost: 100,
      netPayments: 40,
    },
  }

  const items = [
    { cost: { totalCost: 30 } },
  ]

  const invalidAmounts = [
    null,
    undefined,
    '',
    '30.00',
    true,
    false,
    NaN,
    Infinity,
    -Infinity,
    -1,
    30.001,
    Number.MAX_SAFE_INTEGER,
  ]

  it.each(invalidAmounts)(
    'rejects invalid rental total %s',
    (totalCost) => {
      expect(calculateCancellationEstimate(
        {
          financialSummary: {
            totalCost,
            netPayments: 40,
          },
        },
        items
      )).toBeNull()
    }
  )

  it.each(invalidAmounts)(
    'rejects invalid net payments %s',
    (netPayments) => {
      expect(calculateCancellationEstimate(
        {
          financialSummary: {
            totalCost: 100,
            netPayments,
          },
        },
        items
      )).toBeNull()
    }
  )

  it.each(invalidAmounts)(
    'rejects invalid cancelled item cost %s',
    (totalCost) => {
      expect(calculateCancellationEstimate(
        rental,
        [{ cost: { totalCost } }]
      )).toBeNull()
    }
  )

  it('rejects a missing rental', () => {
    expect(calculateCancellationEstimate(
      null,
      items
    )).toBeNull()
  })

  it('rejects an empty item selection', () => {
    expect(calculateCancellationEstimate(
      rental,
      []
    )).toBeNull()
  })

  it('rejects a missing item selection', () => {
    expect(calculateCancellationEstimate(
      rental,
      undefined
    )).toBeNull()
  })

  it('rejects an invalid item selection type', () => {
    expect(calculateCancellationEstimate(
      rental,
      {}
    )).toBeNull()
  })

  it('rejects an item with missing cost information', () => {
    expect(calculateCancellationEstimate(
      rental,
      [{}]
    )).toBeNull()
  })

  it('rejects a missing selected item', () => {
    expect(calculateCancellationEstimate(
      rental,
      [null]
    )).toBeNull()
  })

  it('rejects an unsafe combined cancelled cost', () => {
    expect(calculateCancellationEstimate(
      {
        totalCost: 90071992547400,
        netPayments: 0,
      },
      [
        { cost: { totalCost: 50000000000000 } },
        { cost: { totalCost: 50000000000000 } },
      ]
    )).toBeNull()
  })

  it('supports cancellation of a zero-cost item', () => {
    expect(calculateCancellationEstimate(
      rental,
      [{ cost: { totalCost: 0 } }]
    )).toEqual({
      currentTotal: 100,
      cancelledCost: 0,
      updatedTotal: 100,
      netPayments: 40,
      outstandingBalance: 60,
      refundDue: 0,
    })
  })

  it('supports cancellation of a zero-cost rental', () => {
    expect(calculateCancellationEstimate(
      {
        totalCost: 0,
        netPayments: 0,
      },
      [{ cost: { totalCost: 0 } }]
    )).toEqual({
      currentTotal: 0,
      cancelledCost: 0,
      updatedTotal: 0,
      netPayments: 0,
      outstandingBalance: 0,
      refundDue: 0,
    })
  })

  it('calculates combined cancelled costs accurately', () => {
    expect(calculateCancellationEstimate(
      {
        totalCost: 0.5,
        netPayments: 0.4,
      },
      [
        { cost: { totalCost: 0.1 } },
        { cost: { totalCost: 0.2 } },
      ]
    )).toEqual({
      currentTotal: 0.5,
      cancelledCost: 0.3,
      updatedTotal: 0.2,
      netPayments: 0.4,
      outstandingBalance: 0,
      refundDue: 0.2,
    })
  })

  it('prioritizes financial summary over top-level values', () => {
    expect(calculateCancellationEstimate(
      {
        totalCost: 200,
        netPayments: 100,
        financialSummary: {
          totalCost: 100,
          netPayments: 40,
        },
      },
      items
    )).toEqual({
      currentTotal: 100,
      cancelledCost: 30,
      updatedTotal: 70,
      netPayments: 40,
      outstandingBalance: 30,
      refundDue: 0,
    })
  })
})