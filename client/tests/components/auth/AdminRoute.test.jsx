import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

import {
  MemoryRouter,
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from 'react-router-dom'

import AdminRoute from '../../../src/components/auth/AdminRoute'
import ProtectedRoute from '../../../src/components/auth/ProtectedRoute'
import useAuth from '../../../src/hooks/useAuth'

vi.mock('../../../src/hooks/useAuth', () => ({
  default: vi.fn(),
}))

beforeEach(() => {
  vi.resetAllMocks()

  useAuth.mockReturnValue({
    isAuthenticated: true,
    isAdmin: false,
    loading: false,
  })
})

function DashboardStub() {
  const location = useLocation()
  const navigationType = useNavigationType()

  return (
    <div>
      <h1>Dashboard page</h1>

      <span data-testid="current-path">
        {location.pathname}
      </span>

      <span data-testid="navigation-type">
        {navigationType}
      </span>
    </div>
  )
}

function renderRoute({
  isAuthenticated = true,
  isAdmin = false,
  loading = false,
  nested = false,
} = {}) {
  useAuth.mockReturnValue({
    isAuthenticated,
    isAdmin,
    loading,
  })

  const adminRoutes = (
    <Route element={<AdminRoute />}>
      <Route
        path="/staff"
        element={<h1>Staff management page</h1>}
      />
    </Route>
  )

  return render(
    <MemoryRouter initialEntries={['/staff']}>
      <Routes>
        <Route
          path="/"
          element={<DashboardStub />}
        />

        <Route
          path="/login"
          element={<h1>Login page</h1>}
        />

        {nested ? (
          <Route element={<ProtectedRoute />}>
            {adminRoutes}
          </Route>
        ) : (
          adminRoutes
        )}
      </Routes>
    </MemoryRouter>
  )
}

// =========================
// Permission loading
// =========================

describe('AdminRoute loading state', () => {
  it.each([
    true,
    false,
  ])('displays loading while checking permissions (%s)', (isAdmin) => {
    renderRoute({
      isAdmin,
      loading: true,
    })

    expect(screen.getByRole('status'))
      .toHaveTextContent('Checking permissions...')

    expect(screen.queryByRole('heading', {
      name: 'Staff management page',
    })).not.toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Dashboard page',
    })).not.toBeInTheDocument()
  })
})

// =========================
// Administrator access
// =========================

describe('AdminRoute administrator access', () => {
  it('renders administrator content for admins', () => {
    renderRoute({
      isAdmin: true,
    })

    expect(screen.getByRole('heading', {
      name: 'Staff management page',
    })).toBeInTheDocument()
  })

  it('does not redirect administrators to the dashboard', () => {
    renderRoute({
      isAdmin: true,
    })

    expect(screen.queryByRole('heading', {
      name: 'Dashboard page',
    })).not.toBeInTheDocument()
  })

  it('does not display loading after permission verification', () => {
    renderRoute({
      isAdmin: true,
      loading: false,
    })

    expect(screen.queryByRole('status'))
      .not.toBeInTheDocument()
  })
})

// =========================
// Non-administrator access
// =========================

describe('AdminRoute non-administrator access', () => {
  it('redirects regular staff to the dashboard', async () => {
    renderRoute({
      isAdmin: false,
    })

    expect(await screen.findByRole('heading', {
      name: 'Dashboard page',
    })).toBeInTheDocument()
  })

  it('does not render administrator content for regular staff', async () => {
    renderRoute({
      isAdmin: false,
    })

    await screen.findByRole('heading', {
      name: 'Dashboard page',
    })

    expect(screen.queryByRole('heading', {
      name: 'Staff management page',
    })).not.toBeInTheDocument()
  })

  it('redirects to the root pathname', async () => {
    renderRoute({
      isAdmin: false,
    })

    await screen.findByRole('heading', {
      name: 'Dashboard page',
    })

    expect(screen.getByTestId('current-path'))
      .toHaveTextContent(/^\/$/)
  })

  it('uses replace navigation when redirecting regular staff', async () => {
    renderRoute({
      isAdmin: false,
    })

    await screen.findByRole('heading', {
      name: 'Dashboard page',
    })

    expect(screen.getByTestId('navigation-type'))
      .toHaveTextContent('REPLACE')
  })
})

// =========================
// Nested authentication
// =========================

describe('AdminRoute nested within ProtectedRoute', () => {
  it('checks authentication before administrator permissions', () => {
    renderRoute({
      nested: true,
      loading: true,
      isAuthenticated: false,
      isAdmin: false,
    })

    expect(screen.getByRole('status'))
      .toHaveTextContent('Checking session...')

    expect(screen.queryByText('Checking permissions...'))
      .not.toBeInTheDocument()
  })

  it('redirects unauthenticated users to login', async () => {
    renderRoute({
      nested: true,
      isAuthenticated: false,
      isAdmin: false,
    })

    expect(await screen.findByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Staff management page',
    })).not.toBeInTheDocument()
  })

  it('redirects authenticated regular staff to the dashboard', async () => {
    renderRoute({
      nested: true,
      isAuthenticated: true,
      isAdmin: false,
    })

    expect(await screen.findByRole('heading', {
      name: 'Dashboard page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Staff management page',
    })).not.toBeInTheDocument()
  })

  it('allows authenticated administrators to access staff management', () => {
    renderRoute({
      nested: true,
      isAuthenticated: true,
      isAdmin: true,
    })

    expect(screen.getByRole('heading', {
      name: 'Staff management page',
    })).toBeInTheDocument()
  })

  it('rejects unauthenticated users even if the admin flag is true', async () => {
    renderRoute({
      nested: true,
      isAuthenticated: false,
      isAdmin: true,
    })

    expect(await screen.findByRole('heading', {
      name: 'Login page',
    })).toBeInTheDocument()

    expect(screen.queryByRole('heading', {
      name: 'Staff management page',
    })).not.toBeInTheDocument()
  })
})