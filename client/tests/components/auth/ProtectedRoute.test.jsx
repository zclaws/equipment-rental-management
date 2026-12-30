import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

import {
  MemoryRouter,
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from 'react-router-dom'

import ProtectedRoute from '../../../src/components/auth/ProtectedRoute'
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

function LoginPageStub() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const from = location.state?.from

  return (
    <div>
      <h1>Login page</h1>

      <span data-testid="current-path">
        {location.pathname}
      </span>

      <span data-testid="from-path">
        {from?.pathname ?? ''}
      </span>

      <span data-testid="from-search">
        {from?.search ?? ''}
      </span>

      <span data-testid="from-hash">
        {from?.hash ?? ''}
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
  initialPath = '/rentals',
} = {}) {
  useAuth.mockReturnValue({
    isAuthenticated,
    loading,
  })

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/login"
          element={<LoginPageStub />}
        />

        <Route element={<ProtectedRoute />}>
          <Route
            path="/"
            element={<h1>Dashboard page</h1>}
          />

          <Route
            path="/rentals"
            element={<h1>Rentals page</h1>}
          />

          <Route
            path="/rentals/:id"
            element={<h1>Rental details page</h1>}
          />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

// =========================
// Authentication loading
// =========================

describe('ProtectedRoute loading state', () => {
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
      name: 'Rentals page',
    })).not.toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Login page',
    })).not.toBeInTheDocument()
  })
})

// =========================
// Authenticated access
// =========================

describe('ProtectedRoute authenticated access', () => {
  it('renders protected content for authenticated users', () => {
    renderRoute({
      isAuthenticated: true,
    })

    expect(screen.getByRole('heading', {
      name: 'Rentals page',
    })).toBeInTheDocument()
  })

  it('allows authenticated users to access the dashboard', () => {
    renderRoute({
      isAuthenticated: true,
      initialPath: '/',
    })

    expect(screen.getByRole('heading', {
      name: 'Dashboard page',
    })).toBeInTheDocument()
  })

  it('allows authenticated users to access rental details', () => {
    renderRoute({
      isAuthenticated: true,
      initialPath: '/rentals/25',
    })

    expect(screen.getByRole('heading', {
      name: 'Rental details page',
    })).toBeInTheDocument()
  })

  it('does not display the login page when authenticated', () => {
    renderRoute({
      isAuthenticated: true,
    })

    expect(screen.queryByRole('heading', {
      name: 'Login page',
    })).not.toBeInTheDocument()
  })

  it('does not display loading after authentication completes', () => {
    renderRoute({
      isAuthenticated: true,
      loading: false,
    })

    expect(screen.queryByRole('status'))
      .not.toBeInTheDocument()
  })
})

// =========================
// Unauthenticated access
// =========================

describe('ProtectedRoute unauthenticated access', () => {
  it('redirects unauthenticated users to login', async () => {
    renderRoute()

    expect(await screen.findByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()

    expect(screen.getByTestId('current-path'))
      .toHaveTextContent('/login')
  })

  it('does not render protected content', async () => {
    renderRoute()

    await screen.findByRole('heading', {
      name: 'Login page',
    })

    expect(screen.queryByRole('heading', {
      name: 'Rentals page',
    })).not.toBeInTheDocument()
  })

  it('redirects unauthenticated dashboard requests', async () => {
    renderRoute({
      initialPath: '/',
    })

    expect(await screen.findByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Dashboard page',
    })).not.toBeInTheDocument()
  })

  it('redirects unauthenticated rental detail requests', async () => {
    renderRoute({
      initialPath: '/rentals/25',
    })

    expect(await screen.findByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Rental details page',
    })).not.toBeInTheDocument()
  })
})

// =========================
// Redirect location
// =========================

describe('ProtectedRoute redirect location', () => {
  it('preserves the originally requested pathname', async () => {
    renderRoute({
      initialPath: '/rentals/25',
    })

    await screen.findByRole('heading', {
      name: 'Login page',
    })

    expect(screen.getByTestId('from-path'))
      .toHaveTextContent('/rentals/25')
  })

  it('preserves query parameters', async () => {
    renderRoute({
      initialPath: '/rentals?status=Active&page=2',
    })

    await screen.findByRole('heading', {
      name: 'Login page',
    })

    expect(screen.getByTestId('from-search'))
      .toHaveTextContent('?status=Active&page=2')
  })

  it('preserves the requested hash', async () => {
    renderRoute({
      initialPath: '/rentals/25#payments',
    })

    await screen.findByRole('heading', {
      name: 'Login page',
    })

    expect(screen.getByTestId('from-hash'))
      .toHaveTextContent('#payments')
  })

  it('preserves pathname, query and hash together', async () => {
    renderRoute({
      initialPath: '/rentals/25?tab=details#payments',
    })

    await screen.findByRole('heading', {
      name: 'Login page',
    })

    expect(screen.getByTestId('from-path'))
      .toHaveTextContent('/rentals/25')

    expect(screen.getByTestId('from-search'))
      .toHaveTextContent('?tab=details')

    expect(screen.getByTestId('from-hash'))
      .toHaveTextContent('#payments')
  })

  it('uses replace navigation when redirecting to login', async () => {
    renderRoute()

    await screen.findByRole('heading', {
      name: 'Login page',
    })

    expect(screen.getByTestId('navigation-type'))
      .toHaveTextContent('REPLACE')
  })
})

// =========================
// Authentication transitions
// =========================

describe('ProtectedRoute authentication transitions', () => {
  it('renders protected content after session verification succeeds', () => {
    const { rerender } = renderRoute({
      loading: true,
    })

    expect(screen.getByRole('status'))
      .toBeInTheDocument()

    useAuth.mockReturnValue({
      isAuthenticated: true,
      loading: false,
    })

    rerender(
      <MemoryRouter initialEntries={['/rentals']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route
              path="/rentals"
              element={<h1>Rentals page</h1>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', {
      name: 'Rentals page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('status'))
      .not.toBeInTheDocument()
  })
})