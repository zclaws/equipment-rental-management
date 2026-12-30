import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'

import {
  getAccessToken,
  setAccessToken,
  removeAccessToken,
} from '../../src/utils/tokenStorage'

const TOKEN_KEY = 'equipmentRentalAccessToken'

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

// =========================
// Token retrieval
// =========================

describe('getAccessToken', () => {
  it('returns null when no token is stored', () => {
    expect(getAccessToken()).toBeNull()
  })

  it('returns the stored access token', () => {
    sessionStorage.setItem(TOKEN_KEY, 'valid-token')

    expect(getAccessToken()).toBe('valid-token')
  })

  it.each([
    '',
    ' ',
    '   ',
    'null',
    'undefined',
    ' token',
    'token ',
    'invalid token',
    'token\nvalue',
    'token\tvalue',
  ])('rejects invalid stored tokens (%#)', (token) => {
    sessionStorage.setItem(TOKEN_KEY, token)

    expect(getAccessToken()).toBeNull()
  })

  it('returns null when storage access fails', () => {
    vi.spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

    expect(getAccessToken()).toBeNull()
  })
})

// =========================
// Token storage
// =========================

describe('setAccessToken', () => {
  it('stores a valid access token', () => {
    setAccessToken('valid-token')

    expect(sessionStorage.getItem(TOKEN_KEY))
      .toBe('valid-token')
  })

  it('replaces an existing access token', () => {
    setAccessToken('old-token')
    setAccessToken('new-token')

    expect(getAccessToken()).toBe('new-token')
  })

  it('preserves a JWT-like token exactly', () => {
    const token = 'header.payload.signature'

    setAccessToken(token)

    expect(getAccessToken()).toBe(token)
  })

  it.each([
    null,
    undefined,
    '',
    ' ',
    '   ',
    'null',
    'undefined',
    ' token',
    'token ',
    'invalid token',
    'token\nvalue',
    'token\tvalue',
    123,
    true,
    false,
    {},
    [],
    ['valid-token'],
  ])('rejects invalid access tokens (%#)', (token) => {
    expect(() => setAccessToken(token))
      .toThrow('Invalid access token.')

    expect(sessionStorage.getItem(TOKEN_KEY))
      .toBeNull()
  })

  it('preserves the existing token when a replacement is invalid', () => {
    setAccessToken('existing-token')

    expect(() => setAccessToken(null))
      .toThrow('Invalid access token.')

    expect(getAccessToken()).toBe('existing-token')
  })

  it('throws when the token cannot be stored', () => {
    vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

    expect(() => setAccessToken('valid-token'))
      .toThrow('Unable to store the authentication session.')
  })
})

// =========================
// Token removal
// =========================

describe('removeAccessToken', () => {
  it('removes the stored access token', () => {
    setAccessToken('valid-token')

    removeAccessToken()

    expect(getAccessToken()).toBeNull()
  })

  it('does not throw when no token is stored', () => {
    expect(() => removeAccessToken()).not.toThrow()
  })

  it('does not remove unrelated session storage entries', () => {
    sessionStorage.setItem('unrelated-key', 'keep-value')
    setAccessToken('valid-token')

    removeAccessToken()

    expect(getAccessToken()).toBeNull()

    expect(sessionStorage.getItem('unrelated-key'))
      .toBe('keep-value')
  })

  it('does not throw when storage removal fails', () => {
    vi.spyOn(Storage.prototype, 'removeItem')
      .mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

    expect(() => removeAccessToken()).not.toThrow()
  })
})

// =========================
// Storage isolation
// =========================

describe('Token storage isolation', () => {
  it('does not store the access token in localStorage', () => {
    localStorage.removeItem(TOKEN_KEY)

    setAccessToken('valid-token')

    expect(sessionStorage.getItem(TOKEN_KEY))
      .toBe('valid-token')

    expect(localStorage.getItem(TOKEN_KEY))
      .toBeNull()
  })

  it('supports the complete token storage lifecycle', () => {
    expect(getAccessToken()).toBeNull()

    setAccessToken('first-token')
    expect(getAccessToken()).toBe('first-token')

    setAccessToken('second-token')
    expect(getAccessToken()).toBe('second-token')

    removeAccessToken()
    expect(getAccessToken()).toBeNull()
  })
})