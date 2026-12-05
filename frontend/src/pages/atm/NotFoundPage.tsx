import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/layouts/AuthLayout';
import { useAuthStore } from '@/store/authStore';

export function NotFoundPage() {
  const user = useAuthStore((s) => s.user);
  const target = user?.role === 'ADMIN' ? '/admin/dashboard' : user ? '/dashboard' : '/login';

  return (
    <AuthLayout
      title="404 — Page Not Found"
      subtitle="The requested route does not exist"
      badgeText="Navigation"
    >
      <div className="flex flex-col items-center text-center space-y-4 py-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB]/15 text-[#38BDF8]">
          <Compass className="h-7 w-7" />
        </div>
        <p className="text-sm text-[#94A3B8]">
          Let us take you back to your primary dashboard.
        </p>
        <Link to={target} className="w-full">
          <Button fullWidth>Go Back</Button>
        </Link>
      </div>
    </AuthLayout>
  );
}
