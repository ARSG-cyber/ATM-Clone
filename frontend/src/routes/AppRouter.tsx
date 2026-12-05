import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/layouts/AdminLayout';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { AccountsPage } from '@/pages/admin/AccountsPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AuditLogsPage } from '@/pages/admin/AuditLogsPage';
import { CardsManagementPage } from '@/pages/admin/CardsManagementPage';
import { CustomerDetailsPage } from '@/pages/admin/CustomerDetailsPage';
import { CustomersPage } from '@/pages/admin/CustomersPage';
import { TransactionsManagementPage } from '@/pages/admin/TransactionsManagementPage';
import { AtmOperationsPage } from '@/pages/atm/AtmOperationsPage';
import { CardsPage } from '@/pages/atm/CardsPage';
import { ChangePinPage } from '@/pages/atm/ChangePinPage';
import { DashboardPage } from '@/pages/atm/DashboardPage';
import { DepositPage } from '@/pages/atm/DepositPage';
import { NotFoundPage } from '@/pages/atm/NotFoundPage';
import { ProfilePage } from '@/pages/atm/ProfilePage';
import { SupportPage } from '@/pages/atm/SupportPage';
import { TransactionDetailsPage } from '@/pages/atm/TransactionDetailsPage';
import { TransactionsPage } from '@/pages/atm/TransactionsPage';
import { TransferPage } from '@/pages/atm/TransferPage';
import { WithdrawPage } from '@/pages/atm/WithdrawPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage';
import { useAuthStore } from '@/store/authStore';
import { ProtectedRoute } from './ProtectedRoute';

function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Customer Routes */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} redirectTo="/login" />}>
        <Route element={<CustomerLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/atm" element={<AtmOperationsPage />} />
          <Route path="/withdraw" element={<WithdrawPage />} />
          <Route path="/deposit" element={<DepositPage />} />
          <Route path="/transfer" element={<TransferPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/transactions/:id" element={<TransactionDetailsPage />} />
          <Route path="/cards" element={<CardsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/change-pin" element={<ChangePinPage />} />
          <Route path="/support" element={<SupportPage />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} redirectTo="/admin/login" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/customers" element={<CustomersPage />} />
          <Route path="/admin/customers/:id" element={<CustomerDetailsPage />} />
          <Route path="/admin/accounts" element={<AccountsPage />} />
          <Route path="/admin/cards" element={<CardsManagementPage />} />
          <Route path="/admin/transactions" element={<TransactionsManagementPage />} />
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
