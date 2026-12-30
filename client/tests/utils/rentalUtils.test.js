
import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  getRentalActivity,
  getPaymentStatusLabel,
  getOutstandingItemCount,
  getBusinessToday,
  calculateRentalDays,
  calculateEstimatedCost,
  datesOverlap,
  hasDraftUnitConflict,
  calculateDraftTotal,
  countUniqueDraftUnits,
  formatRentalTimestamp,
  formatRentalDate,
  getPaymentMethodLabel,
  getCancellationReasonLabel,
  addRentalDateDays,
  calculateDateDifference,
  isValidRentalDate,
  isValidMoneyAmount,
  isValidDailyPrice,
  isValidRentalDraft
} from '../../src/utils/rentalUtils'

afterEach(() => {
  vi.useRealTimers()
})

// =========================
// Rental activity
// =========================

describe('getRentalActivity', () => {
  it.each([
    [null, 'None'],
    [{ status: 'Completed', overdueItems: 2 }, 'None'],
    [{ status: 'Cancelled' }, 'None'],
    [{ status: 'Active' }, 'None'],
    [{ status: 'Active', reservedItems: 1 }, 'Reserved'],
    [{
      status: 'Active',
      borrowedItems: 1,
      reservedItems: 2,
    }, 'Borrowing'],
    [{
      status: 'Active',
      expiredItems: 1,
      borrowedItems: 2,
      reservedItems: 3,
    }, 'Expired'],
    [{
      status: 'Active',
      overdueItems: 1,
      expiredItems: 2,
      borrowedItems: 3,
      reservedItems: 4,
    }, 'Overdue'],
  ])('returns the correct rental activity (%#)', (rental, expected) => {
    expect(getRentalActivity(rental)).toBe(expected)
  })
})

// =========================
// Display labels
// =========================

describe('Rental display labels', () => {
  it.each([
    ['NotRequired', 'Not Required'],
    ['Unpaid', 'Unpaid'],
    ['PartiallyPaid', 'Partially Paid'],
    ['Paid', 'Paid'],
    ['Overpaid', 'Overpaid'],
    ['Unknown', 'Unknown'],
  ])('formats payment status %s', (status, expected) => {
    expect(getPaymentStatusLabel(status)).toBe(expected)
  })

  it.each([
    ['Cash', 'Cash'],
    ['DebitCard', 'Debit Card'],
    ['CreditCard', 'Credit Card'],
    ['ETransfer', 'E-Transfer'],
    ['Other', 'Other'],
    ['Unknown', 'Unknown'],
    [null, '—'],
  ])('formats payment method %s', (method, expected) => {
    expect(getPaymentMethodLabel(method)).toBe(expected)
  })

  it.each([
    ['CustomerRequest', 'Customer request'],
    ['NoShow', 'Customer no-show'],
    ['EquipmentUnavailable', 'Equipment unavailable'],
    ['CustomerRestricted', 'Customer restricted'],
    ['BookingError', 'Booking error'],
    ['Other', 'Other'],
    ['Unknown', 'Unknown'],
    [null, '—'],
  ])('formats cancellation reason %s', (reason, expected) => {
    expect(getCancellationReasonLabel(reason)).toBe(expected)
  })
})

// =========================
// Outstanding items
// =========================

describe('getOutstandingItemCount', () => {
  it('counts all outstanding item categories', () => {
    expect(getOutstandingItemCount({
      reservedItems: 2,
      expiredItems: 1,
      borrowedItems: 3,
      overdueItems: 2,
      returnedItems: 5,
      cancelledItems: 4,
    })).toBe(8)
  })

  it('treats missing counts as zero', () => {
    expect(getOutstandingItemCount({})).toBe(0)
  })

  it('handles partially populated counts', () => {
    expect(getOutstandingItemCount({
      reservedItems: 2,
      borrowedItems: null,
    })).toBe(2)
  })
})

// =========================
// Toronto business date
// =========================

describe('getBusinessToday', () => {
  it.each([
    ['2026-12-30T04:59:00Z', '2026-12-29'],
    ['2026-12-30T05:00:00Z', '2026-12-30'],
    ['2026-07-01T03:59:00Z', '2026-06-30'],
    ['2026-07-01T04:00:00Z', '2026-07-01'],
  ])('uses the Toronto business date for %s', (timestamp, expected) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(timestamp))

    expect(getBusinessToday()).toBe(expected)
  })
})

// =========================
// Rental date calculations
// =========================

describe('calculateRentalDays', () => {
  it.each([
    ['2026-12-29', '2026-12-29', 1],
    ['2026-12-29', '2026-12-31', 3],
    ['2026-12-30', '2027-01-02', 4],
    ['2024-02-28', '2024-03-01', 3],
    ['2026-03-07', '2026-03-09', 3],
    ['2026-12-31', '2026-12-29', 0],
    ['', '2026-12-31', 0],
    ['2026-12-29', null, 0],
  ])('calculates inclusive days from %s to %s', (start, due, expected) => {
    expect(calculateRentalDays(start, due)).toBe(expected)
  })
})

describe('addRentalDateDays', () => {
  it.each([
    ['2026-12-29', 1, '2026-12-30'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2024-02-28', 1, '2024-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
  ])('adds days to %s', (date, days, expected) => {
    expect(addRentalDateDays(date, days)).toBe(expected)
  })
})

describe('calculateDateDifference', () => {
  it.each([
    ['2026-12-29', '2026-12-29', 0],
    ['2026-12-29', '2026-12-31', 2],
    ['2026-12-31', '2027-01-02', 2],
    ['2026-12-31', '2026-12-29', -2],
    ['', '2026-12-29', 0],
  ])('calculates date difference from %s to %s', (start, end, expected) => {
    expect(calculateDateDifference(start, end)).toBe(expected)
  })
})

// =========================
// Date formatting
// =========================

describe('Rental date formatting', () => {
  it('preserves the date-only value', () => {
    expect(formatRentalDate('2026-12-29'))
      .toBe('Dec 29, 2026')
  })

  it('formats timestamps in the Toronto timezone', () => {
    const timestamp = '2026-12-30T02:30:00Z'

    const expected = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Toronto',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp))

    expect(formatRentalTimestamp(timestamp)).toBe(expected)
  })

  it('returns an em dash for missing values', () => {
    expect(formatRentalDate(null)).toBe('—')
    expect(formatRentalTimestamp(null)).toBe('—')
  })
})

// =========================
// Draft reservation conflicts
// =========================

describe('datesOverlap', () => {
  it.each([
    ['2026-12-27', '2026-12-28', false],
    ['2026-12-28', '2026-12-29', true],
    ['2026-12-29', '2026-12-31', true],
    ['2026-12-30', '2026-12-30', true],
    ['2026-12-28', '2027-01-01', true],
    ['2026-12-31', '2027-01-02', true],
    ['2027-01-01', '2027-01-03', false],
  ])('checks overlap with %s to %s', (start, due, expected) => {
    expect(datesOverlap(
      '2026-12-29',
      '2026-12-31',
      start,
      due
    )).toBe(expected)
  })
})

describe('hasDraftUnitConflict', () => {
  const draftItems = [
    {
      equipmentUnitId: 1,
      startDate: '2026-12-29',
      dueDate: '2026-12-31',
    },
  ]

  it('rejects overlapping dates for the same unit', () => {
    expect(hasDraftUnitConflict(
      draftItems, 1, '2026-12-31', '2027-01-02'
    )).toBe(true)
  })

  it('allows non-overlapping dates for the same unit', () => {
    expect(hasDraftUnitConflict(
      draftItems, 1, '2027-01-01', '2027-01-03'
    )).toBe(false)
  })

  it('allows overlapping dates for a different unit', () => {
    expect(hasDraftUnitConflict(
      draftItems, 2, '2026-12-29', '2026-12-31'
    )).toBe(false)
  })

  it('returns false for an empty draft', () => {
    expect(hasDraftUnitConflict(
      [], 1, '2026-12-29', '2026-12-31'
    )).toBe(false)
  })
})

// =========================
// Draft calculations
// =========================

describe('calculateEstimatedCost', () => {
  it.each([
    [20, '2026-12-29', '2026-12-29', 20],
    [20, '2026-12-29', '2026-12-31', 60],
    [19.99, '2026-12-29', '2026-12-31', 59.97],
    [15.50, '2026-12-29', '2026-12-30', 31],
    [0, '2026-12-29', '2026-12-31', 0],
    [0.01, '2026-12-29', '2026-12-31', 0.03],
    [99999999.99, '2026-12-29', '2026-12-29', 99999999.99],
  ])('calculates estimated cost at daily price %s', (
    price,
    start,
    due,
    expected
  ) => {
    expect(calculateEstimatedCost(price, start, due))
      .toBe(expected)
  })

  it.each([
    '15.50',
    null,
    undefined,
    '',
    -20,
    NaN,
    Infinity,
    19.999,
    100000000,
  ])('rejects invalid daily price %s', (price) => {
    expect(calculateEstimatedCost(
      price,
      '2026-12-29',
      '2026-12-31'
    )).toBeNull()
  })

  it.each([
    ['2026-12-31', '2026-12-29'],
    ['2026-02-30', '2026-03-01'],
    ['2026-12-29', '2026-13-01'],
    ['', '2026-12-31'],
    ['2026-12-29', null],
  ])('rejects invalid rental period %s to %s', (
    start,
    due
  ) => {
    expect(calculateEstimatedCost(20, start, due))
      .toBeNull()
  })

  it('rejects an unsafe monetary calculation', () => {
    expect(calculateEstimatedCost(
      99999999.99,
      '0001-01-01',
      '9999-12-31'
    )).toBeNull()
  })
})

describe('calculateDraftTotal', () => {
  it('returns zero for an empty draft', () => {
    expect(calculateDraftTotal([])).toBe(0)
  })

  it('calculates the combined cost of multiple items', () => {
    const items = [
      {
        dailyPrice: 19.99,
        startDate: '2026-12-29',
        dueDate: '2026-12-31',
      },
      {
        dailyPrice: 15.50,
        startDate: '2026-12-29',
        dueDate: '2026-12-30',
      },
    ]

    expect(calculateDraftTotal(items)).toBe(90.97)
  })

  it('avoids floating-point accumulation errors', () => {
    const items = [
      {
        dailyPrice: 0.1,
        startDate: '2026-12-29',
        dueDate: '2026-12-29',
      },
      {
        dailyPrice: 0.2,
        startDate: '2026-12-29',
        dueDate: '2026-12-29',
      },
    ]

    expect(calculateDraftTotal(items)).toBe(0.3)
  })

  it('returns zero for a valid free rental', () => {
    expect(calculateDraftTotal([
      {
        dailyPrice: 0,
        startDate: '2026-12-29',
        dueDate: '2026-12-31',
      },
    ])).toBe(0)
  })

  it.each([
    { dailyPrice: null },
    { dailyPrice: -20 },
    { dailyPrice: '20' },
    { dailyPrice: 20.555 },
    { dailyPrice: 100000000 },
    { startDate: 'invalid-date' },
    { dueDate: '2026-02-30' },
    { dueDate: '2026-12-28' },
  ])('rejects a draft containing an invalid item (%#)', (overrides) => {
    const validItem = {
      dailyPrice: 20,
      startDate: '2026-12-29',
      dueDate: '2026-12-31',
    }

    expect(calculateDraftTotal([
      validItem,
      {
        ...validItem,
        ...overrides,
      },
    ])).toBeNull()
  })

  it('rejects an unsafe combined draft total', () => {
    const item = {
      dailyPrice: 99999999.99,
      startDate: '2026-01-01',
      dueDate: '4000-01-01',
    }

    expect(calculateEstimatedCost(
      item.dailyPrice,
      item.startDate,
      item.dueDate
    )).not.toBeNull()

    expect(calculateDraftTotal([item, item]))
      .toBeNull()
  })
})

describe('countUniqueDraftUnits', () => {
  it('counts each equipment unit only once', () => {
    expect(countUniqueDraftUnits([
      { equipmentUnitId: 1 },
      { equipmentUnitId: 1 },
      { equipmentUnitId: 2 },
      { equipmentUnitId: 3 },
    ])).toBe(3)
  })

  it('returns zero for an empty draft', () => {
    expect(countUniqueDraftUnits([])).toBe(0)
  })
})


describe('Invalid rental date handling', () => {
  it.each([
    'invalid-date',
    '2026-13-01',
    '2026-02-29',
    '2026-02-30',
    '2026-04-31',
    '2026-1-01',
    '2026-12-29T12:00:00Z',
  ])('rejects invalid rental date %s', (value) => {
    expect(formatRentalDate(value)).toBe('—')
  })

  it.each([
    'invalid-timestamp',
    '2026-13-01T12:00:00Z',
    '2026-01-32T12:00:00Z',
  ])('handles invalid timestamp %s', (value) => {
    expect(formatRentalTimestamp(value)).toBe('—')
  })

  it.each([
    ['invalid-date', '2026-12-31'],
    ['2026-12-29', 'invalid-date'],
    ['2026-02-29', '2026-03-01'],
    ['2026-02-28', '2026-02-30'],
    ['2026-04-31', '2026-05-02'],
    ['2026-12-29', '2026-13-01'],
  ])('returns zero for invalid rental period %s to %s', (
    start,
    due
  ) => {
    expect(calculateRentalDays(start, due)).toBe(0)
  })
})


describe('isValidRentalDate', () => {
  it.each([
    '2026-12-29',
    '2024-02-29',
    '2026-01-01',
  ])('accepts valid date %s', (value) => {
    expect(isValidRentalDate(value)).toBe(true)
  })

  it.each([
    null,
    undefined,
    '',
    'invalid-date',
    '2026-02-29',
    '2026-02-30',
    '2026-13-01',
    '2026-1-01',
    '2026-12-29T12:00:00Z',
  ])('rejects invalid date %s', (value) => {
    expect(isValidRentalDate(value)).toBe(false)
  })
})

describe('addRentalDateDays invalid inputs', () => {
  it.each([
    null,
    undefined,
    '',
    'invalid-date',
    '2026-02-30',
  ])('returns an empty string for invalid date %s', (value) => {
    expect(addRentalDateDays(value, 1)).toBe('')
  })

  it.each([
    NaN,
    Infinity,
    1.5,
    undefined,
    '1',
  ])('rejects invalid day offset %s', (days) => {
    expect(addRentalDateDays('2026-12-29', days))
      .toBe('')
  })

  it('rejects dates outside the supported range', () => {
    expect(addRentalDateDays('9999-12-31', 1))
      .toBe('')
  })
})

describe('calculateDateDifference invalid inputs', () => {
  it.each([
    ['invalid-date', '2026-12-31'],
    ['2026-12-29', 'invalid-date'],
    ['2026-02-30', '2026-03-01'],
    ['2026-12-29', '2026-13-01'],
    [null, '2026-12-31'],
    ['2026-12-29', undefined],
  ])('handles invalid dates %s and %s', (start, end) => {
    expect(calculateDateDifference(start, end)).toBe(0)
  })
})

// =========================
// Monetary validation
// =========================

describe('isValidMoneyAmount', () => {
  it.each([
    0,
    0.01,
    0.1,
    0.29,
    19.99,
    100,
    1234.56,
    99999999.99,
  ])('accepts valid monetary amount %s', (value) => {
    expect(isValidMoneyAmount(value)).toBe(true)
  })

  it.each([
    null,
    undefined,
    '',
    '20',
    true,
    false,
    NaN,
    Infinity,
    -Infinity,
    -0.01,
    -100,
    0.001,
    19.999,
    Number.MAX_SAFE_INTEGER,
  ])('rejects invalid monetary amount %s', (value) => {
    expect(isValidMoneyAmount(value)).toBe(false)
  })
})

describe('isValidDailyPrice', () => {
  it.each([
    0,
    0.01,
    19.99,
    100,
    99999999.99,
  ])('accepts valid daily price %s', (value) => {
    expect(isValidDailyPrice(value)).toBe(true)
  })

  it.each([
    -0.01,
    100000000,
    99999999.999,
    20.555,
    null,
    undefined,
    '20',
    NaN,
    Infinity,
  ])('rejects invalid daily price %s', (value) => {
    expect(isValidDailyPrice(value)).toBe(false)
  })

  it('distinguishes general monetary amounts from daily prices', () => {
    expect(isValidMoneyAmount(100000000)).toBe(true)
    expect(isValidDailyPrice(100000000)).toBe(false)
  })
})

// =========================
// Rental draft validation
// =========================

describe('isValidRentalDraft', () => {
  const today = '2026-12-29'

  const validItem = {
    equipmentUnitId: 1,
    dailyPrice: 19.99,
    startDate: '2026-12-29',
    dueDate: '2026-12-31',
  }

  it('accepts a valid rental draft', () => {
    expect(isValidRentalDraft(
      [validItem],
      today
    )).toBe(true)
  })

  it('accepts multiple valid rental items', () => {
    expect(isValidRentalDraft([
      validItem,
      {
        ...validItem,
        equipmentUnitId: 2,
        dailyPrice: 15.50,
      },
    ], today)).toBe(true)
  })

  it('accepts zero-priced equipment', () => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        dailyPrice: 0,
      },
    ], today)).toBe(true)
  })

  it('accepts a same-day reservation', () => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        dueDate: today,
      },
    ], today)).toBe(true)
  })

  it('accepts a future reservation', () => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        startDate: '2027-01-01',
        dueDate: '2027-01-03',
      },
    ], today)).toBe(true)
  })

  it('accepts the maximum supported equipment unit ID', () => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        equipmentUnitId: 2147483647,
      },
    ], today)).toBe(true)
  })

  it.each([
    [],
    null,
    undefined,
    {},
    'invalid-draft',
  ])('rejects an empty or invalid draft (%#)', (items) => {
    expect(isValidRentalDraft(items, today))
      .toBe(false)
  })

  it.each([
    0,
    -1,
    1.5,
    '1',
    null,
    undefined,
    NaN,
    Infinity,
    2147483648,
  ])('rejects invalid equipment unit ID %s', (id) => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        equipmentUnitId: id,
      },
    ], today)).toBe(false)
  })

  it.each([
    { startDate: '2026-12-28' },
    { startDate: '2026-02-30' },
    { startDate: '' },
    { startDate: null },
    { dueDate: '2026-12-28' },
    { dueDate: '2026-13-01' },
    { dueDate: undefined },
  ])('rejects invalid reservation dates (%#)', (overrides) => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        ...overrides,
      },
    ], today)).toBe(false)
  })

  it.each([
    -20,
    null,
    undefined,
    '20',
    19.999,
    100000000,
    NaN,
    Infinity,
  ])('rejects invalid draft daily price %s', (price) => {
    expect(isValidRentalDraft([
      {
        ...validItem,
        dailyPrice: price,
      },
    ], today)).toBe(false)
  })

  it.each([
    '',
    null,
    'invalid-date',
    '2026-02-30',
  ])('rejects invalid business date %s', (businessDate) => {
    expect(isValidRentalDraft(
      [validItem],
      businessDate
    )).toBe(false)
  })

  it('rejects a draft when only one item is invalid', () => {
    expect(isValidRentalDraft([
      validItem,
      {
        ...validItem,
        equipmentUnitId: 2,
        dailyPrice: -10,
      },
    ], today)).toBe(false)
  })

  it('rejects a draft with an unsafe total', () => {
    const expensiveItem = {
      ...validItem,
      dailyPrice: 99999999.99,
      dueDate: '4000-01-01',
    }

    expect(isValidRentalDraft([
      expensiveItem,
      {
        ...expensiveItem,
        equipmentUnitId: 2,
      },
    ], today)).toBe(false)
  })

  it('rejects a reservation that becomes invalid after midnight', () => {
    expect(isValidRentalDraft(
      [validItem],
      '2026-12-29'
    )).toBe(true)

    expect(isValidRentalDraft(
      [validItem],
      '2026-12-30'
    )).toBe(false)
  })

  it('uses the current business date by default', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-29T17:00:00Z'))

    expect(isValidRentalDraft([validItem]))
      .toBe(true)
  })
})