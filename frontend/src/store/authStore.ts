import { create } from 'zustand';
import { accountService } from '@/services/accountService';
import { authService } from '@/services/authService';
import type { Account, User } from '@/types';

interface AuthState {
  user: User | null;
  accounts: Account[];
  selectedAccountId: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;

  initializeSession: () => Promise<void>;
  loginCustomer: (cardNumber: string, pin: string) => Promise<User>;
  loginAdmin: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshAccounts: () => Promise<void>;
  setSelectedAccountId: (accountId: string) => void;
  updateUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accounts: [],
  selectedAccountId: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,

  initializeSession: async () => {
    if (get().isInitialized) return;
    set({ isLoading: true });
    try {
      const me = await authService.getMe();
      const accounts =
        me.user.role === 'CUSTOMER' ? await accountService.getMyAccounts() : me.accounts;
      const activeAcc = accounts.find((a) => a.status === 'ACTIVE') ?? accounts[0];
      set({
        user: me.user,
        accounts,
        selectedAccountId: activeAcc?.id ?? null,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
      });
    } catch {
      set({
        user: null,
        accounts: [],
        selectedAccountId: null,
        isAuthenticated: false,
        isInitialized: true,
        isLoading: false,
      });
    }
  },

  loginCustomer: async (cardNumber, pin) => {
    set({ isLoading: true });
    try {
      const res = await authService.loginCustomer({ cardNumber, pin });
      const accounts = await accountService.getMyAccounts();
      const activeAcc = accounts.find((a) => a.status === 'ACTIVE') ?? accounts[0];
      set({
        user: res.user,
        accounts,
        selectedAccountId: activeAcc?.id ?? null,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
      });
      return res.user;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loginAdmin: async (email, password) => {
    set({ isLoading: true });
    try {
      const res = await authService.loginAdmin({ email, password });
      set({
        user: res.user,
        accounts: [],
        selectedAccountId: null,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
      });
      return res.user;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } finally {
      set({
        user: null,
        accounts: [],
        selectedAccountId: null,
        isAuthenticated: false,
        isInitialized: true,
        isLoading: false,
      });
    }
  },

  refreshAccounts: async () => {
    if (get().user?.role !== 'CUSTOMER') return;
    const accounts = await accountService.getMyAccounts();
    const currentSelected = get().selectedAccountId;
    const stillExists = accounts.some((a) => a.id === currentSelected);
    set({
      accounts,
      selectedAccountId: stillExists
        ? currentSelected
        : (accounts.find((a) => a.status === 'ACTIVE') ?? accounts[0])?.id ?? null,
    });
  },

  setSelectedAccountId: (accountId) => set({ selectedAccountId: accountId }),

  updateUser: (user) => set({ user }),
}));
