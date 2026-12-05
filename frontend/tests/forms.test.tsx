import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from '@/pages/auth/LoginPage';
import { WithdrawPage } from '@/pages/atm/WithdrawPage';
import { useAuthStore } from '@/store/authStore';

describe('Form validation and user interaction', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        id: 'u1',
        firstName: 'Alice',
        lastName: 'Morgan',
        email: 'alice@example.com',
        phoneNumber: null,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      accounts: [
        {
          id: 'acc-1',
          accountNumber: '401000001001',
          accountType: 'CHECKING',
          currency: 'USD',
          currentBalanceCents: 485000,
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
        },
      ],
      selectedAccountId: 'acc-1',
      isAuthenticated: true,
      isInitialized: true,
      isLoading: false,
    });
  });

  it('shows validation errors on LoginPage when submitting empty fields', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /authenticate card/i }));

    expect(
      await screen.findByText(/enter a valid 16-digit simulated card number/i),
    ).toBeInTheDocument();
    expect(await screen.findByText(/pin must be 4 to 6 digits/i)).toBeInTheDocument();
  });

  it('autofills demo credentials and submits customer login', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue({
      id: 'u1',
      firstName: 'Alice',
      lastName: 'Morgan',
      email: 'alice@example.com',
      phoneNumber: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });
    useAuthStore.setState({ loginCustomer: loginMock });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByText(/Alice Morgan \(Active\)/i));
    await user.click(screen.getByRole('button', { name: /authenticate card/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('4532890010010001', '1234');
    });
  });

  it('validates withdrawal amount and opens confirmation dialog on quick preset', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <WithdrawPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: '$100' }));
    await user.click(screen.getByRole('button', { name: /review withdrawal/i }));

    expect(await screen.findByText(/confirm cash withdrawal/i)).toBeInTheDocument();
    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });
});
