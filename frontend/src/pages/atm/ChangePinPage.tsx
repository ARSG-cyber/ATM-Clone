import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { getErrorMessage } from '@/services/api';
import { authService } from '@/services/authService';

const changePinSchema = z
  .object({
    currentPin: z.string().regex(/^\d{4,6}$/, 'Current PIN must be 4 to 6 digits'),
    newPin: z.string().regex(/^\d{4,6}$/, 'New PIN must be 4 to 6 digits'),
    confirmPin: z.string().regex(/^\d{4,6}$/, 'Confirm PIN must be 4 to 6 digits'),
  })
  .refine((d) => d.newPin !== d.currentPin, {
    message: 'New PIN must differ from current PIN',
    path: ['newPin'],
  })
  .refine((d) => d.newPin === d.confirmPin, {
    message: 'New PIN confirmation does not match',
    path: ['confirmPin'],
  });

type ChangePinValues = z.infer<typeof changePinSchema>;

export function ChangePinPage() {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePinValues>({
    resolver: zodResolver(changePinSchema),
  });

  const onSubmit = async (values: ChangePinValues) => {
    setSubmitting(true);
    try {
      await authService.changePin({
        currentPin: values.currentPin,
        newPin: values.newPin,
      });
      toast.success('Your ATM PIN has been updated securely.');
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to change ATM PIN'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Change ATM PIN</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Your PIN is hashed with bcrypt on the server and never stored or logged in plain text.
        </p>
      </div>

      <Card className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl border border-[#10B981]/20 bg-[#10B981]/5 p-3.5 text-xs text-[#94A3B8]">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#10B981]" />
          <span>Choose a 4 to 6 digit numeric PIN that is different from your current PIN.</span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <PasswordInput
            label="Current PIN"
            placeholder="••••"
            inputMode="numeric"
            maxLength={6}
            error={errors.currentPin?.message}
            {...register('currentPin')}
          />

          <PasswordInput
            label="New PIN"
            placeholder="••••"
            inputMode="numeric"
            maxLength={6}
            error={errors.newPin?.message}
            {...register('newPin')}
          />

          <PasswordInput
            label="Confirm New PIN"
            placeholder="••••"
            inputMode="numeric"
            maxLength={6}
            error={errors.confirmPin?.message}
            {...register('confirmPin')}
          />

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={submitting}
            leftIcon={<KeyRound className="h-4 w-4" />}
          >
            Update ATM PIN
          </Button>
        </form>
      </Card>
    </div>
  );
}
