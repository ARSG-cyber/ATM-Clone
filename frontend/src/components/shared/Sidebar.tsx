import type { ElementType } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  Cpu,
  CreditCard,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  ReceiptText,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { AppLogo } from './AppLogo';

export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

const ICON_MAP: Record<string, ElementType> = {
  LayoutDashboard,
  Cpu,
  ArrowUpFromLine,
  ArrowDownToLine,
  ArrowLeftRight,
  ReceiptText,
  CreditCard,
  Settings,
  LifeBuoy,
  Users,
  Landmark,
  ShieldAlert,
  SlidersHorizontal,
};

interface SidebarProps {
  items: readonly NavItem[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  subtitle?: string;
}

export function Sidebar({
  items,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
  subtitle = 'ATM Simulator',
}: SidebarProps) {
  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Primary Navigation">
      {items.map((item) => {
        const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={isMobile ? onCloseMobile : undefined}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#2563EB]/20 to-[#38BDF8]/10 text-[#F8FAFC] border border-[#38BDF8]/25 shadow-sm'
                  : 'text-[#94A3B8] hover:bg-[#17243A]/70 hover:text-[#F8FAFC] border border-transparent'
              }`
            }
            title={collapsed && !isMobile ? item.label : undefined}
          >
            <Icon className="h-[18px] w-[18px] shrink-0 text-current" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-[rgba(148,163,184,0.14)] bg-[#101A2D] transition-all duration-200 ${
          collapsed ? 'w-[78px]' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[rgba(148,163,184,0.12)]">
          <AppLogo collapsed={collapsed} subtitle={subtitle} />
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#17243A] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-[rgba(148,163,184,0.12)] p-3">
          {!collapsed && (
            <div className="mb-3 rounded-xl border border-[#10B981]/20 bg-[#10B981]/5 px-3 py-2">
              <p className="text-[11px] font-semibold text-[#10B981]">Educational Sandbox</p>
              <p className="text-[11px] text-[#94A3B8]">Simulated funds only</p>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#FCA5A5] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#040814]/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#101A2D] border-r border-[rgba(148,163,184,0.14)]">
            <div className="flex h-16 items-center justify-between px-4 border-b border-[rgba(148,163,184,0.12)]">
              <AppLogo subtitle={subtitle} />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#17243A] hover:text-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="border-t border-[rgba(148,163,184,0.12)] p-3">
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#FCA5A5] hover:bg-[#EF4444]/10 transition-colors"
              >
                <LogOut className="h-[18px] w-[18px]" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
