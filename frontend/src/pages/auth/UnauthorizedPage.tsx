import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/layouts/AuthLayout';
import { useAuthStore } from '@/store/authStore';

export function UnauthorizedPage() {
  const user = useAuthStore((s) => s.user);
  const homePath = user?.role === 'ADMIN' ? '/admin/dashboard' : user ? '/dashboard' : '/login';

  return (
    <AuthLayout
      title="Access Restricted"
      subtitle="Your role does not permit access to this route"
      badgeText="Authorization Guard"
    >
      <div className="flex flex-col items-center text-center space-y-4 py-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EF4444]/15 text-[#EF4444]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="text-sm text-[#94A3B8]">
          All sensitive operations are protected by server-side Role-Based Access Control (RBAC).
        </p>
        <Link to={homePath} className="w-full">
          <Button fullWidth>Return to Authorized Workspace</Button>
        </Link>
      </div>
    </AuthLayout>
  );
}
