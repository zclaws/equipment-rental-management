import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

import {
  MemoryRouter,
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from 'react-router-dom'

import PublicRoute from '../../../src/components/auth/PublicRoute'
import useAuth from '../../../src/hooks/useAuth'

vi.mock('../../../src/hooks/useAuth', () => ({
  default: vi.fn(),
}))

beforeEach(() => {
  vi.resetAllMocks()

  useAuth.mockReturnValue({
    isAuthenticated: false,
    loading: false,
  })
})

function DestinationStub({ title }) {
  const location = useLocation()
  const navigationType = useNavigationType()

  return (
    <div>
      <h1>{title}</h1>

      <span data-testid="current-path">
        {location.pathname}
      </span>

      <span data-testid="current-search">
        {location.search}
      </span>

      <span data-testid="current-hash">
        {location.hash}
      </span>

      <span data-testid="navigation-type">
        {navigationType}
      </span>
    </div>
  )
}

function renderRoute({
  isAuthenticated = false,
  loading = false,
  state = null,
} = {}) {
  useAuth.mockReturnValue({
    isAuthenticated,
    loading,
  })

  return render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: '/login',
          state,
        },
      ]}
    >
      <Routes>
        <Route element={<PublicRoute />}>
          <Route
            path="/login"
            element={<h1>Login page</h1>}
          />
        </Route>

        <Route
          path="/"
          element={
            <DestinationStub title="Dashboard page" />
          }
        />

        <Route
          path="/rentals"
          element={
            <DestinationStub title="Rentals page" />
          }
        />

        <Route
          path="/rentals/:id"
          element={
            <DestinationStub title="Rental details page" />
          }
        />

        <Route
          path="/customers"
          element={
            <DestinationStub title="Customers page" />
          }
        />

        <Route
          path="*"
          element={
            <DestinationStub title="Unknown page" />
          }
        />
      </Routes>
    </MemoryRouter>
  )
}

// =========================
// Authentication loading
// =========================

describe('PublicRoute loading state', () => {
  it.each([
    true,
    false,
  ])('displays loading while checking authentication (%s)', (
    isAuthenticated
  ) => {
    renderRoute({
      isAuthenticated,
      loading: true,
    })

    expect(screen.getByRole('status'))
      .toHaveTextContent('Checking session...')

    expect(screen.queryByRole('heading', {
      name: 'Login page',
    })).not.toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Dashboard page',
    })).not.toBeInTheDocument()
  })
})

// =========================
// Unauthenticated access
// =========================

describe('PublicRoute unauthenticated access', () => {
  it('renders the login page for unauthenticated users', () => {
    renderRoute()

    expect(screen.getByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()
  })

  it('does not redirect unauthenticated users to the dashboard', () => {
    renderRoute()

    expect(screen.queryByRole('heading', {
      name: 'Dashboard page',
    })).not.toBeInTheDocument()
  })

  it('allows login access when a previous location exists', () => {
    renderRoute({
      state: {
        from: {
          pathname: '/rentals',
        },
      },
    })

    expect(screen.getByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Rentals page',
    })).not.toBeInTheDocument()
  })
})

// =========================
// Authenticated access
// =========================

describe('PublicRoute authenticated access', () => {
  it('redirects authenticated users to the dashboard by default', async () => {
    renderRoute({
      isAuthenticated: true,
    })

    expect(await screen.findByRole('heading', {
      name: 'Dashboard page',
    })).toBeInTheDocument()
  })

  it('does not render the login page for authenticated users', async () => {
    renderRoute({
      isAuthenticated: true,
    })

    await screen.findByRole('heading', {
      name: 'Dashboard page',
    })

    expect(screen.queryByRole('heading', {
      name: 'Login page',
    })).not.toBeInTheDocument()
  })

  it('uses replace navigation when redirecting authenticated users', async () => {
    renderRoute({
      isAuthenticated: true,
    })

    await screen.findByRole('heading', {
      name: 'Dashboard page',
    })

    expect(screen.getByTestId('navigation-type'))
      .toHaveTextContent('REPLACE')
  })
})

// =========================
// Valid redirect destinations
// =========================

describe('PublicRoute valid redirect destinations', () => {
  it.each([
    ['/rentals', 'Rentals page'],
    ['/rentals/25', 'Rental details page'],
    ['/customers', 'Customers page'],
    ['/', 'Dashboard page'],
  ])('redirects to the original location %s', async (
    pathname,
    title
  ) => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname,
        },
      },
    })

    expect(await screen.findByRole('heading', {
      name: title,
    })).toBeInTheDocument()

    expect(screen.getByTestId('current-path').textContent)
      .toBe(pathname)
  })

  it('preserves query parameters', async () => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname: '/rentals',
          search: '?status=Active&page=2',
        },
      },
    })

    await screen.findByRole('heading', {
      name: 'Rentals page',
    })

    expect(screen.getByTestId('current-search'))
      .toHaveTextContent('?status=Active&page=2')
  })

  it('preserves the requested hash', async () => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname: '/rentals/25',
          hash: '#payments',
        },
      },
    })

    await screen.findByRole('heading', {
      name: 'Rental details page',
    })

    expect(screen.getByTestId('current-hash'))
      .toHaveTextContent('#payments')
  })

  it('preserves pathname, query and hash together', async () => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname: '/rentals/25',
          search: '?tab=details',
          hash: '#payments',
        },
      },
    })

    await screen.findByRole('heading', {
      name: 'Rental details page',
    })

    expect(screen.getByTestId('current-path'))
      .toHaveTextContent('/rentals/25')

    expect(screen.getByTestId('current-search'))
      .toHaveTextContent('?tab=details')

    expect(screen.getByTestId('current-hash'))
      .toHaveTextContent('#payments')
  })

  it('defaults missing search and hash to empty strings', async () => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname: '/rentals',
        },
      },
    })

    await screen.findByRole('heading', {
      name: 'Rentals page',
    })

    expect(screen.getByTestId('current-search'))
      .toBeEmptyDOMElement()

    expect(screen.getByTestId('current-hash'))
      .toBeEmptyDOMElement()
  })

  it('uses replace navigation for a preserved destination', async () => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname: '/rentals',
        },
      },
    })

    await screen.findByRole('heading', {
      name: 'Rentals page',
    })

    expect(screen.getByTestId('navigation-type'))
      .toHaveTextContent('REPLACE')
  })
})

// =========================
// Invalid redirect destinations
// =========================

describe('PublicRoute invalid redirect destinations', () => {
  it.each([
    '/login',
    '',
    'rentals',
    'https://example.com',
    'http://example.com',
    '//example.com',
    '//example.com/rentals',
    '///example.com',
    'javascript:alert(1)',
    'mailto:test@example.com',
  ])('redirects invalid destination %s to the dashboard', async (
    pathname
  ) => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname,
        },
      },
    })

    expect(await screen.findByRole('heading', {
      name: 'Dashboard page',
    })).toBeInTheDocument()

    expect(screen.getByTestId('current-path'))
      .toHaveTextContent(/^\/$/)
  })

  it.each([
    null,
    {},
    { from: null },
    { from: {} },
    { from: { pathname: null } },
    { from: { pathname: undefined } },
  ])('handles missing redirect information (%#)', async (state) => {
    renderRoute({
      isAuthenticated: true,
      state,
    })

    expect(await screen.findByRole('heading', {
      name: 'Dashboard page',
    })).toBeInTheDocument()
  })

  it('prevents redirecting back to login with query and hash', async () => {
    renderRoute({
      isAuthenticated: true,
      state: {
        from: {
          pathname: '/login',
          search: '?redirect=rentals',
          hash: '#login',
        },
      },
    })

    await screen.findByRole('heading', {
      name: 'Dashboard page',
    })

    expect(screen.getByTestId('current-search'))
      .toBeEmptyDOMElement()

    expect(screen.getByTestId('current-hash'))
      .toBeEmptyDOMElement()
  })
})