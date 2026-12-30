
import { describe, it, expect } from 'vitest'
import {
  formatDate,
  formatDateTime,
} from '../../src/utils/formatDate'

describe('formatDate', () => {
  it.each([
    ['2026-12-29', 'Dec 29, 2026'],
    ['2026-01-01', 'Jan 1, 2026'],
    ['2026-12-31', 'Dec 31, 2026'],
    ['2024-02-29', 'Feb 29, 2024'],
  ])('formats date-only value %s', (value, expected) => {
    expect(formatDate(value)).toBe(expected)
  })

  it('formats a local timestamp without displaying time', () => {
    expect(formatDate('2026-12-29T14:30:00'))
      .toBe('Dec 29, 2026')
  })

  it.each([
    null,
    undefined,
    '',
  ])('returns an em dash for missing value %s', (value) => {
    expect(formatDate(value)).toBe('—')
  })

  it.each([
    'invalid-date',
    '2026-13-01',
    '2026-01-32',
  ])('returns an em dash for invalid date %s', (value) => {
    expect(formatDate(value)).toBe('—')
  })
})

describe('formatDateTime', () => {
  it.each([
    '2026-12-29T14:30:00',
    '2026-01-01T00:00:00',
    '2026-12-31T23:59:00',
    '2026-12-29T14:30:00Z',
  ])('formats timestamp %s using the local timezone', (value) => {
    const expected = new Date(value).toLocaleString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })

    expect(formatDateTime(value)).toBe(expected)
  })

  it.each([
    null,
    undefined,
    '',
  ])('returns an em dash for missing value %s', (value) => {
    expect(formatDateTime(value)).toBe('—')
  })

  it.each([
    'invalid-date',
    '2026-13-01T14:30:00',
  ])('returns an em dash for invalid timestamp %s', (value) => {
    expect(formatDateTime(value)).toBe('—')
  })
})
