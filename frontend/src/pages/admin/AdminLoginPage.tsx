import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Mail, Shield, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { AuthLayout } from '@/layouts/AuthLayout';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/authStore';

const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid administrator email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export function AdminLoginPage() {
  const navigate = useNavigate();
  const loginAdmin = useAuthStore((s) => s.loginAdmin);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
  });

  const onSubmit = async (values: AdminLoginValues) => {
    setServerError(null);
    try {
      await loginAdmin(values.email, values.password);
      toast.success('Signed into VaultLine Admin Console');
      navigate('/admin/dashboard', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Administrator authentication failed');
      setServerError(msg);
      toast.error(msg);
    }
  };

  const autofillAdmin = () => {
    setValue('email', 'admin@atmsim.local', { shouldValidate: true });
    setValue('password', 'AdminSim#2026!', { shouldValidate: true });
    setServerError(null);
  };

  return (
    <AuthLayout
      title="Administrator Console"
      subtitle="Sign in to manage simulated customers, accounts, cards, and audit logs"
      badgeText="Role-Protected Admin Portal"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Admin Email"
          type="email"
          placeholder="admin@atmsim.local"
          leftAddon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          placeholder="••••••••••••"
          error={errors.password?.message}
          {...register('password')}
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isSubmitting}
          leftIcon={<Shield className="h-4 w-4" />}
        >
          Sign In as Administrator
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0D1628] p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
            <Sparkles className="h-3.5 w-3.5" />
            Dev Seed Admin
          </span>
          <button
            type="button"
            onClick={autofillAdmin}
            className="text-[11px] font-medium text-[#10B981] hover:underline cursor-pointer"
          >
            Autofill Demo Admin
          </button>
        </div>
        <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
          admin@atmsim.local / AdminSim#2026!
        </p>
      </div>

      <div className="mt-5 border-t border-[rgba(148,163,184,0.12)] pt-4">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Customer ATM Login
        </Link>
      </div>
    </AuthLayout>
  );
}
