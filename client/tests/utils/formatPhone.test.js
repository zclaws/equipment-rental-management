
import { describe, it, expect } from 'vitest'
import { formatPhone } from '../../src/utils/formatPhone'

describe('formatPhone', () => {
  it.each([
    ['+16135551234', '613-555-1234'],
    ['+14165559876', '416-555-9876'],
    ['+19055550123', '905-555-0123'],
  ])('formats North American phone number %s', (value, expected) => {
    expect(formatPhone(value)).toBe(expected)
  })

  it.each([
    '613-555-1234',
    '(613) 555-1234',
    '6135551234',
    '+85212345678',
    '+1 613 555 1234',
  ])('preserves existing or unsupported format %s', (value) => {
    expect(formatPhone(value)).toBe(value)
  })

  it.each([
    '+1613555123',
    '+161355512345',
    '+1613555ABCD',
  ])('preserves malformed phone number %s', (value) => {
    expect(formatPhone(value)).toBe(value)
  })

  it.each([
    null,
    undefined,
    '',
  ])('returns an em dash for missing value %s', (value) => {
    expect(formatPhone(value)).toBe('—')
  })
})
