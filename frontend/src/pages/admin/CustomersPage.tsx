import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, type TableColumn } from '@/components/ui/Table';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type { AdminCustomerItem, PaginationMeta, UserStatus } from '@/types';
import { formatCurrency, parseDollarsToCents } from '@/utils/format';

const createCustomerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Valid email is required'),
  phoneNumber: z.string().trim().optional(),
  initialAccountType: z.enum(['CHECKING', 'SAVINGS']),
  initialDepositDollars: z.string(),
});

type CreateCustomerValues = z.infer<typeof createCustomerSchema>;

export function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<AdminCustomerItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
  const [createOpen, setCreateOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateCustomerValues>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      initialAccountType: 'CHECKING',
      initialDepositDollars: '500',
    },
  });

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listCustomers({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setCustomers(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load customers'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let active = true;
    adminService
      .listCustomers({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      })
      .then((res) => {
        if (!active) return;
        setCustomers(res.items);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load customers'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, statusFilter]);

  const onCreateCustomer = async (values: CreateCustomerValues) => {
    const depositCents =
      values.initialDepositDollars.trim() === '' || values.initialDepositDollars.trim() === '0'
        ? 0
        : parseDollarsToCents(values.initialDepositDollars);

    if (depositCents === null) {
      toast.error('Invalid initial deposit amount');
      return;
    }

    try {
      await adminService.createCustomer({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phoneNumber: values.phoneNumber || undefined,
        initialAccountType: values.initialAccountType,
        initialDepositCents: depositCents,
      });
      toast.success('Simulated customer and initial account created');
      setCreateOpen(false);
      reset();
      void loadCustomers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create customer'));
    }
  };

  const handleToggleStatus = async (customer: AdminCustomerItem) => {
    const nextStatus: UserStatus = customer.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await adminService.updateCustomer(customer.id, { status: nextStatus });
      toast.success(`Customer status set to ${nextStatus}`);
      void loadCustomers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to update status'));
    }
  };

  const columns: TableColumn<AdminCustomerItem>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (c) => (
        <div>
          <p className="font-medium text-[#F8FAFC]">
            {c.firstName} {c.lastName}
          </p>
          <p className="text-xs text-[#94A3B8]">{c.email}</p>
        </div>
      ),
    },
    {
      key: 'accounts',
      header: 'Accounts',
      render: (c) => (
        <span className="text-xs text-[#F8FAFC]">{c.accounts.length} linked</span>
      ),
    },
    {
      key: 'balance',
      header: 'Total Balance',
      render: (c) => {
        const total = c.accounts.reduce((sum, a) => sum + a.currentBalanceCents, 0);
        return <span className="font-mono-tabular font-semibold text-[#F8FAFC]">{formatCurrency(total)}</span>;
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => (
        <Badge tone={c.status === 'ACTIVE' ? 'green' : c.status === 'SUSPENDED' ? 'amber' : 'red'}>
          {c.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate(`/admin/customers/${c.id}`)}
          >
            Details
          </Button>
          <Button
            size="sm"
            variant={c.status === 'ACTIVE' ? 'danger' : 'success'}
            onClick={() => void handleToggleStatus(c)}
          >
            {c.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Customers</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Create, inspect, suspend, or reactivate simulated customer profiles.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
          New Customer
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2">
            <Search className="h-4 w-4 text-[#64748B] mr-2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name or email..."
              className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter customer status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as UserStatus | '');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
          >
            <option value="" className="bg-[#111C30]">All Statuses</option>
            <option value="ACTIVE" className="bg-[#111C30]">Active</option>
            <option value="SUSPENDED" className="bg-[#111C30]">Suspended</option>
            <option value="DISABLED" className="bg-[#111C30]">Disabled</option>
          </select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadCustomers()} />
        ) : customers.length === 0 ? (
          <EmptyState title="No customers found" description="Try adjusting your search query." />
        ) : (
          <>
            <Table
              columns={columns}
              data={customers}
              keyExtractor={(c) => c.id}
              onRowClick={(c) => navigate(`/admin/customers/${c.id}`)}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Simulated Customer"
        description="Creates a customer profile and an initial bank account."
      >
        <form onSubmit={handleSubmit(onCreateCustomer)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First Name" error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
          <Input label="Phone (Optional)" placeholder="+15550109999" {...register('phoneNumber')} />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
                Account Type
              </label>
              <select
                {...register('initialAccountType')}
                className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F8FAFC]"
              >
                <option value="CHECKING">CHECKING</option>
                <option value="SAVINGS">SAVINGS</option>
              </select>
            </div>
            <Input
              label="Opening Deposit ($)"
              placeholder="500.00"
              {...register('initialDepositDollars')}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting} leftIcon={<UserPlus className="h-4 w-4" />}>
              Create Customer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
