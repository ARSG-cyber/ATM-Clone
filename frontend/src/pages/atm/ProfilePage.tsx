import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getErrorMessage } from '@/services/api';
import { customerService } from '@/services/customerService';
import { useAuthStore } from '@/store/authStore';

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^\+?[1-9]\d{6,14}$/.test(v),
      'Use E.164 format like +15550101001',
    ),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phoneNumber: user?.phoneNumber ?? '',
    },
  });

  useEffect(() => {
    customerService
      .getMe()
      .then((fresh) => {
        updateUser(fresh);
        reset({
          firstName: fresh.firstName,
          lastName: fresh.lastName,
          phoneNumber: fresh.phoneNumber ?? '',
        });
      })
      .catch(() => undefined);
  }, [reset, updateUser]);

  const onSubmit = async (values: ProfileFormValues) => {
    setSaving(true);
    try {
      const updated = await customerService.updateMe({
        firstName: values.firstName,
        lastName: values.lastName,
        phoneNumber: values.phoneNumber === '' ? null : values.phoneNumber,
      });
      updateUser(updated);
      toast.success('Profile settings updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Account Settings</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage your simulated customer contact details and ATM security credentials.
          </p>
        </div>
        <Link to="/change-pin">
          <Button variant="secondary" leftIcon={<KeyRound className="h-4 w-4" />}>
            Change ATM PIN
          </Button>
        </Link>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-[rgba(148,163,184,0.12)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#38BDF8]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-[#94A3B8]">{user?.email}</p>
            </div>
          </div>
          <Badge tone={user?.status === 'ACTIVE' ? 'green' : 'amber'}>{user?.status}</Badge>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              error={errors.firstName?.message}
              {...register('firstName')}
            />
            <Input
              label="Last Name"
              error={errors.lastName?.message}
              {...register('lastName')}
            />
          </div>

          <Input
            label="Phone Number"
            placeholder="+15550101001"
            error={errors.phoneNumber?.message}
            {...register('phoneNumber')}
          />

          <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
