import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRouter } from '@/routes/AppRouter';
import { useAuthStore } from '@/store/authStore';

describe('Routing and role protection', () => {
  it('redirects unauthenticated user from /dashboard to /login', () => {
    useAuthStore.setState({
      user: null,
      accounts: [],
      isAuthenticated: false,
      isInitialized: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRouter />
      </MemoryRouter>,
    );

    expect(screen.getByText(/customer atm access/i)).toBeInTheDocument();
  });

  it('blocks CUSTOMER role from accessing /admin/dashboard and shows UnauthorizedPage', () => {
    useAuthStore.setState({
      user: {
        id: 'cust-1',
        firstName: 'Alice',
        lastName: 'Morgan',
        email: 'alice@example.com',
        phoneNumber: null,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      accounts: [],
      isAuthenticated: true,
      isInitialized: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AppRouter />
      </MemoryRouter>,
    );

    expect(screen.getByText(/access restricted/i)).toBeInTheDocument();
  });
});
