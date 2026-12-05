import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CreditCard, Lock, Shield, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { AuthLayout } from '@/layouts/AuthLayout';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { formatCardInput } from '@/utils/format';

const loginSchema = z.object({
  cardNumber: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine((v) => /^\d{16}$/.test(v), 'Enter a valid 16-digit simulated card number'),
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'PIN must be 4 to 6 digits'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const loginCustomer = useAuthStore((s) => s.loginCustomer);
  const [cardDisplay, setCardDisplay] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      cardNumber: '',
      pin: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await loginCustomer(values.cardNumber, values.pin);
      toast.success('Welcome back to VaultLine ATM');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Authentication failed');
      setServerError(msg);
      toast.error(msg);
    }
  };

  const fillDemoCustomer = (card: string, pin: string) => {
    const formatted = formatCardInput(card);
    setCardDisplay(formatted);
    setValue('cardNumber', card, { shouldValidate: true });
    setValue('pin', pin, { shouldValidate: true });
    setServerError(null);
  };

  return (
    <AuthLayout
      title="Customer ATM Access"
      subtitle="Insert your simulated card number and PIN to continue"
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
          label="Simulated Card Number"
          placeholder="4532 8900 1001 0001"
          inputMode="numeric"
          autoComplete="off"
          value={cardDisplay}
          leftAddon={<CreditCard className="h-4 w-4" />}
          error={errors.cardNumber?.message}
          {...register('cardNumber', {
            onChange: (e) => {
              const formatted = formatCardInput(e.target.value);
              setCardDisplay(formatted);
              setValue('cardNumber', formatted.replace(/\s/g, ''), { shouldValidate: false });
            },
          })}
        />

        <PasswordInput
          label="ATM PIN"
          placeholder="••••"
          inputMode="numeric"
          maxLength={6}
          autoComplete="off"
          error={errors.pin?.message}
          {...register('pin')}
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isSubmitting}
          leftIcon={<Lock className="h-4 w-4" />}
        >
          Authenticate Card
        </Button>
      </form>

      {/* Demo Credentials Box for Educational Sandbox */}
      <div className="mt-6 rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0D1628] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
            <Sparkles className="h-3.5 w-3.5" />
            Demo Customer Accounts
          </span>
          <span className="text-[10px] text-[#64748B]">Click to autofill</span>
        </div>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => fillDemoCustomer('4532890010010001', '1234')}
            className="flex items-center justify-between rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#111C30] px-3 py-2 text-left text-xs hover:border-[#38BDF8]/40 transition-colors cursor-pointer"
          >
            <div>
              <p className="font-medium text-[#F8FAFC]">Alice Morgan (Active)</p>
              <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
                4532 8900 1001 0001
              </p>
            </div>
            <span className="rounded bg-[#17243A] px-2 py-0.5 font-mono-tabular text-[11px] text-[#10B981]">
              PIN: 1234
            </span>
          </button>
          <button
            type="button"
            onClick={() => fillDemoCustomer('4532890020010002', '5678')}
            className="flex items-center justify-between rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#111C30] px-3 py-2 text-left text-xs hover:border-[#38BDF8]/40 transition-colors cursor-pointer"
          >
            <div>
              <p className="font-medium text-[#F8FAFC]">Bob Chen (Active)</p>
              <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
                4532 8900 2001 0002
              </p>
            </div>
            <span className="rounded bg-[#17243A] px-2 py-0.5 font-mono-tabular text-[11px] text-[#10B981]">
              PIN: 5678
            </span>
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[rgba(148,163,184,0.12)] pt-4 text-xs">
        <span className="text-[#94A3B8]">Bank Administrator?</span>
        <Link
          to="/admin/login"
          className="inline-flex items-center gap-1.5 font-medium text-[#38BDF8] hover:underline"
        >
          <Shield className="h-3.5 w-3.5" />
          Admin Portal
        </Link>
      </div>
    </AuthLayout>
  );
}
