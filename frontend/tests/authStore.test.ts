import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accountService } from '@/services/accountService';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';

describe('authStore state management', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: null,
      accounts: [],
      selectedAccountId: null,
      isAuthenticated: false,
      isInitialized: false,
      isLoading: false,
    });
  });

  it('logs in customer and hydrates accounts', async () => {
    vi.spyOn(authService, 'loginCustomer').mockResolvedValue({
      user: {
        id: 'u1',
        firstName: 'Alice',
        lastName: 'Morgan',
        email: 'alice@example.com',
        phoneNumber: null,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
      accounts: [],
      activeCard: {
        id: 'c1',
        maskedNumber: '•••• •••• •••• 0001',
        cardNumberLast4: '0001',
        expiryMonth: 12,
        expiryYear: 2029,
        status: 'ACTIVE',
      },
      csrfToken: 'csrf-123',
    });

    vi.spyOn(accountService, 'getMyAccounts').mockResolvedValue([
      {
        id: 'acc-1',
        accountNumber: '401000001001',
        accountType: 'CHECKING',
        currency: 'USD',
        currentBalanceCents: 485000,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
    ]);

    await useAuthStore.getState().loginCustomer('4532890010010001', '1234');

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.firstName).toBe('Alice');
    expect(state.accounts).toHaveLength(1);
    expect(state.selectedAccountId).toBe('acc-1');
  });

  it('clears state on logout', async () => {
    vi.spyOn(authService, 'logout').mockResolvedValue(undefined);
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
      isAuthenticated: true,
      isInitialized: true,
    });

    await useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.accounts).toHaveLength(0);
  });
});
