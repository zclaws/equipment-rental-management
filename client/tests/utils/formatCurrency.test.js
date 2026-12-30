
import { describe, it, expect } from 'vitest'
import { formatCurrency } from '../../src/utils/formatCurrency'

describe('formatCurrency', () => {
  it.each([
    [0, '$0.00'],
    [20, '$20.00'],
    [19.5, '$19.50'],
    [19.99, '$19.99'],
    [1234.56, '$1,234.56'],
    [1000000, '$1,000,000.00'],
    [-25.5, '-$25.50'],
  ])('formats %s as %s', (value, expected) => {
    expect(formatCurrency(value)).toBe(expected)
  })

  it.each([
    [12.345, '$12.35'],
    [12.344, '$12.34'],
  ])('rounds %s to two decimal places', (value, expected) => {
    expect(formatCurrency(value)).toBe(expected)
  })

  it.each([
    null,
    undefined,
  ])('returns an em dash for %s', (value) => {
    expect(formatCurrency(value)).toBe('—')
  })
})
