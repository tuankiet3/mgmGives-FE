import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/features/auth/types';
import GuestRoute from './GuestRoute';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import RootNotFoundRedirect from './RootNotFoundRedirect';

const { useAuthUserMock } = vi.hoisted(() => ({
  useAuthUserMock: vi.fn(),
}));

vi.mock('@/features/auth/hooks', () => ({
  useAuthUser: useAuthUserMock,
}));

vi.mock('@/features/notification/components/NotificationSocketProvider.tsx', () => ({
  NotificationSocketProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="notification-socket">{children}</div>
  ),
}));

vi.mock('@/shared/layouts/NotFoundPage', () => ({
  default: ({ backTo, backToText }: { backTo: string; backToText: string }) => (
    <div>
      <span>Standalone not found</span>
      <span>{backTo}</span>
      <span>{backToText}</span>
    </div>
  ),
}));

const activeUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 42,
  email: 'member@example.test',
  fullName: 'Test Member',
  role: 'USER',
  status: 'ACTIVE',
  ...overrides,
});

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

function renderNestedGuard(element: ReactNode, initialEntry: string, guardPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path={guardPath} element={element}>
          <Route index element={<div>Guarded content</div>} />
        </Route>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  useAuthUserMock.mockReset();
  useAuthUserMock.mockReturnValue({ data: undefined, isLoading: false });
});

describe('ProtectedRoute', () => {
  it('shows a loading state while authentication is unresolved', () => {
    useAuthUserMock.mockReturnValue({ data: undefined, isLoading: true });

    renderNestedGuard(<ProtectedRoute />, '/protected', '/protected');

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('redirects guests to login while preserving the requested path and query', async () => {
    renderNestedGuard(<ProtectedRoute />, '/protected?tab=tasks', '/protected');

    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/login?redirect=%2Fprotected%3Ftab%3Dtasks',
    );
  });

  it('redirects banned users to login', async () => {
    useAuthUserMock.mockReturnValue({
      data: activeUser({ status: 'BANNED' }),
      isLoading: false,
    });

    renderNestedGuard(<ProtectedRoute />, '/protected', '/protected');

    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/login$/);
  });

  it('honors and clears a safe stored redirect for regular users', async () => {
    window.localStorage.setItem('mgmGivesAuthRedirect', '/campaigns/42?tab=tasks');
    useAuthUserMock.mockReturnValue({ data: activeUser(), isLoading: false });

    renderNestedGuard(<ProtectedRoute />, '/protected', '/protected');

    expect(await screen.findByTestId('location')).toHaveTextContent('/campaigns/42?tab=tasks');
    expect(window.localStorage.getItem('mgmGivesAuthRedirect')).toBeNull();
  });

  it('rejects a stored cross-origin redirect and renders the protected page', () => {
    window.localStorage.setItem('mgmGivesAuthRedirect', '/\\attacker.example/steal');
    useAuthUserMock.mockReturnValue({ data: activeUser(), isLoading: false });

    renderNestedGuard(<ProtectedRoute />, '/protected', '/protected');

    expect(screen.getByText('Guarded content')).toBeInTheDocument();
    expect(screen.getByTestId('notification-socket')).toBeInTheDocument();
  });

  it('prevents regular users from opening admin-only routes', async () => {
    useAuthUserMock.mockReturnValue({ data: activeUser(), isLoading: false });

    renderNestedGuard(<ProtectedRoute adminOnly />, '/protected', '/protected');

    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('allows active administrators into admin-only routes', () => {
    useAuthUserMock.mockReturnValue({
      data: activeUser({ role: 'ADMIN' }),
      isLoading: false,
    });

    renderNestedGuard(<ProtectedRoute adminOnly />, '/protected', '/protected');

    expect(screen.getByText('Guarded content')).toBeInTheDocument();
  });

  it('keeps inactive users on the dashboard only', async () => {
    useAuthUserMock.mockReturnValue({
      data: activeUser({ status: 'INACTIVE' }),
      isLoading: false,
    });

    const firstRender = renderNestedGuard(<ProtectedRoute />, '/protected', '/protected');
    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/dashboard$/);
    firstRender.unmount();

    renderNestedGuard(<ProtectedRoute />, '/dashboard', '/dashboard');
    expect(screen.getByText('Guarded content')).toBeInTheDocument();
    expect(screen.queryByTestId('notification-socket')).not.toBeInTheDocument();
  });
});

describe('GuestRoute', () => {
  it('renders guest-only content for unauthenticated visitors', () => {
    renderNestedGuard(<GuestRoute />, '/login', '/login');

    expect(screen.getByText('Guarded content')).toBeInTheDocument();
  });

  it('redirects regular users to a safe query redirect and clears stored state', async () => {
    window.localStorage.setItem('mgmGivesAuthRedirect', '/dashboard');
    useAuthUserMock.mockReturnValue({ data: activeUser(), isLoading: false });

    renderNestedGuard(<GuestRoute />, '/login?redirect=%2Fcampaigns%2F42%3Ftab%3Dtasks', '/login');

    expect(await screen.findByTestId('location')).toHaveTextContent('/campaigns/42?tab=tasks');
    expect(window.localStorage.getItem('mgmGivesAuthRedirect')).toBeNull();
  });

  it('falls back to the dashboard when redirect candidates are unsafe', async () => {
    window.localStorage.setItem('mgmGivesAuthRedirect', '//attacker.example/stored');
    useAuthUserMock.mockReturnValue({ data: activeUser(), isLoading: false });

    renderNestedGuard(
      <GuestRoute />,
      '/login?redirect=https%3A%2F%2Fattacker.example%2Fquery',
      '/login',
    );

    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/dashboard$/);
  });

  it('sends administrators to the admin dashboard even with a safe redirect', async () => {
    useAuthUserMock.mockReturnValue({
      data: activeUser({ role: 'ADMIN' }),
      isLoading: false,
    });

    renderNestedGuard(<GuestRoute />, '/login?redirect=%2Fcampaigns%2F42', '/login');

    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/admin$/);
  });
});

describe('PublicRoute', () => {
  it('always renders its child route', () => {
    renderNestedGuard(<PublicRoute />, '/public', '/public');

    expect(screen.getByText('Guarded content')).toBeInTheDocument();
  });
});

describe('RootNotFoundRedirect', () => {
  function renderRootNotFound() {
    return render(
      <MemoryRouter initialEntries={['/missing']}>
        <Routes>
          <Route path="/missing" element={<RootNotFoundRedirect />} />
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('shows a loading state while authentication is unresolved', () => {
    useAuthUserMock.mockReturnValue({ data: undefined, isLoading: true });

    renderRootNotFound();

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('redirects administrators to the admin not-found route', async () => {
    useAuthUserMock.mockReturnValue({
      data: activeUser({ role: 'ADMIN' }),
      isLoading: false,
    });

    renderRootNotFound();

    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/admin\/not-found$/);
  });

  it('redirects regular users to the application not-found route', async () => {
    useAuthUserMock.mockReturnValue({ data: activeUser(), isLoading: false });

    renderRootNotFound();

    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/not-found$/);
  });

  it('renders a standalone login-oriented not-found page for guests', () => {
    renderRootNotFound();

    expect(screen.getByText('Standalone not found')).toBeInTheDocument();
    expect(screen.getByText('/login')).toBeInTheDocument();
    expect(screen.getByText('Back to Login')).toBeInTheDocument();
  });
});
