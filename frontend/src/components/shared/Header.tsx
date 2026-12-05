import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  Search,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAuthStore } from '@/store/authStore';
import { getGreeting } from '@/utils/format';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  isAdmin?: boolean;
}

export function Header({ onOpenMobileMenu, isAdmin = false }: HeaderProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');

  const fullName = user ? `${user.firstName} ${user.lastName}` : 'Guest';
  const initials = user
    ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()
    : 'U';

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const basePath = isAdmin ? '/admin/transactions' : '/transactions';
    navigate(`${basePath}?search=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate(isAdmin ? '/admin/login' : '/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[rgba(148,163,184,0.14)] bg-[#080F1F]/90 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-xl p-2 text-[#94A3B8] hover:bg-[#17243A] hover:text-[#F8FAFC] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden md:block">
          <p className="text-xs text-[#94A3B8]">
            {getGreeting()}, <span className="font-medium text-[#F8FAFC]">{user?.firstName}</span>
          </p>
          <p className="text-[11px] text-[#64748B]">{todayFormatted}</p>
        </div>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md hidden sm:block">
        <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#101A2D] px-3 py-1.5 focus-within:border-[#38BDF8]/60 transition-colors">
          <Search className="h-4 w-4 text-[#64748B] mr-2 shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAdmin
                ? 'Search reference, account, or customer...'
                : 'Search transaction reference...'
            }
            aria-label="Search transactions"
            className="w-full bg-transparent text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>
      </form>

      <div className="flex items-center gap-2 sm:gap-3">
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#101A2D] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#38BDF8]/40 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            </button>
          }
        >
          {() => (
            <div className="p-2.5 space-y-2 w-64">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F8FAFC]">Security & Alerts</span>
                <span className="text-[10px] text-[#10B981]">Active</span>
              </div>
              <div className="rounded-lg bg-[#0D1628] p-2.5 text-xs text-[#94A3B8]">
                Session protected with HttpOnly cookies, CSRF tokens, and atomic ledger verification.
              </div>
            </div>
          )}
        </Dropdown>

        <Dropdown
          trigger={
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#101A2D] py-1.5 pl-1.5 pr-3 hover:border-[#38BDF8]/40 transition-colors cursor-pointer"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-xs font-semibold text-white">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-medium text-[#F8FAFC] leading-tight">{fullName}</p>
                <p className="text-[10px] text-[#94A3B8] leading-tight">
                  {isAdmin ? 'Administrator' : 'Simulated Customer'}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
            </button>
          }
        >
          {(close) => (
            <div className="space-y-1">
              <div className="px-2.5 py-2 border-b border-[rgba(148,163,184,0.12)]">
                <p className="text-xs font-medium text-[#F8FAFC]">{fullName}</p>
                <p className="text-[11px] text-[#94A3B8] truncate">{user?.email}</p>
              </div>
              {!isAdmin ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      navigate('/profile');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#F8FAFC] hover:bg-[#17243A] cursor-pointer"
                  >
                    <UserIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
                    Account Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      navigate('/change-pin');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#F8FAFC] hover:bg-[#17243A] cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#10B981]" />
                    Change ATM PIN
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('/admin/settings');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#F8FAFC] hover:bg-[#17243A] cursor-pointer"
                >
                  <Shield className="h-3.5 w-3.5 text-[#38BDF8]" />
                  System Settings
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  close();
                  void handleLogout();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#FCA5A5] hover:bg-[#EF4444]/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
