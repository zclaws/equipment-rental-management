import { describe, it, expect } from 'vitest'

import {
  validatePassword,
} from '../../src/utils/validatePassword'

// =========================
// Required password
// =========================

describe('Required password', () => {
  it.each([
    null,
    undefined,
    '',
    ' ',
    '   ',
    '\t',
    '\n',
    123,
    0,
    true,
    false,
    {},
    [],
    ['Password123!'],
  ])('rejects missing or invalid password input (%#)', (password) => {
    expect(validatePassword(password))
      .toBe('Password is required.')
  })
})

// =========================
// Password length
// =========================

describe('Password length', () => {
  it.each([
    'Aa1!',
    'Aa1!' + 'a'.repeat(7),
    'Aa1!' + 'a'.repeat(125),
    'Aa1!' + 'a'.repeat(200),
  ])('rejects passwords outside the permitted length (%#)', (password) => {
    expect(validatePassword(password))
      .toBe('Password must contain between 12 and 128 characters.')
  })

  it('accepts a password with exactly 12 characters', () => {
    const password = 'Aa1!' + 'a'.repeat(8)

    expect(password.length).toBe(12)
    expect(validatePassword(password)).toBeNull()
  })

  it('accepts a password with exactly 128 characters', () => {
    const password = 'Aa1!' + 'a'.repeat(124)

    expect(password.length).toBe(128)
    expect(validatePassword(password)).toBeNull()
  })
})

// =========================
// Character requirements
// =========================

describe('Password character requirements', () => {
  it('requires an uppercase letter', () => {
    expect(validatePassword('password123!'))
      .toBe('Password must contain an uppercase letter.')
  })

  it('requires a lowercase letter', () => {
    expect(validatePassword('PASSWORD123!'))
      .toBe('Password must contain a lowercase letter.')
  })

  it('requires a number', () => {
    expect(validatePassword('Password!!!!'))
      .toBe('Password must contain a number.')
  })

  it('requires a special character', () => {
    expect(validatePassword('Password1234'))
      .toBe('Password must contain a special character.')
  })

  it('does not treat whitespace as a special character', () => {
    expect(validatePassword('Password123 '))
      .toBe('Password must contain a special character.')
  })

  it.each([
    '!',
    '@',
    '#',
    '$',
    '%',
    '&',
    '_',
    '-',
    '.',
    '+',
    '=',
  ])('accepts %s as a special character', (character) => {
    expect(validatePassword(`Password123${character}`))
      .toBeNull()
  })
})

// =========================
// Unicode support
// =========================

describe('Unicode password support', () => {
  it('accepts a Unicode uppercase letter', () => {
    expect(validatePassword('Épassword123!'))
      .toBeNull()
  })

  it('accepts a Unicode lowercase letter', () => {
    expect(validatePassword('PASSWORDé123!'))
      .toBeNull()
  })

  it('accepts Unicode decimal digits', () => {
    expect(validatePassword('Password１２３!'))
      .toBeNull()
  })

  it('accepts Unicode punctuation', () => {
    expect(validatePassword('Password123。'))
      .toBeNull()
  })

  it('accepts Unicode symbols', () => {
    expect(validatePassword('Password123€'))
      .toBeNull()
  })
})

// =========================
// Validation priority
// =========================

describe('Password validation priority', () => {
  it('checks required input before length', () => {
    expect(validatePassword(''))
      .toBe('Password is required.')
  })

  it('checks length before character requirements', () => {
    expect(validatePassword('abc'))
      .toBe('Password must contain between 12 and 128 characters.')
  })

  it('checks uppercase before lowercase', () => {
    expect(validatePassword('123456789012'))
      .toBe('Password must contain an uppercase letter.')
  })

  it('checks lowercase before numbers', () => {
    expect(validatePassword('ABCDEFGHIJKL'))
      .toBe('Password must contain a lowercase letter.')
  })

  it('checks numbers before special characters', () => {
    expect(validatePassword('PasswordTest'))
      .toBe('Password must contain a number.')
  })
})

// =========================
// Valid passwords
// =========================

describe('Valid passwords', () => {
  it.each([
    'Password123!',
    'SecurePass2026@',
    'EquipmentRental#2026',
    'My Strong Password 1!',
    ' Password123! ',
  ])('accepts a valid password (%#)', (password) => {
    expect(validatePassword(password)).toBeNull()
  })
})