import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, Landmark } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type { AccountStatus, AccountType, AtmCard, UserStatus } from '@/types';
import { formatCurrency } from '@/utils/format';

interface CustomerDetail {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  status: UserStatus;
  accounts: Array<{
    id: string;
    accountNumber: string;
    accountType: AccountType;
    currency: string;
    currentBalanceCents: number;
    status: AccountStatus;
    createdAt: string;
    cards: AtmCard[];
  }>;
}

export function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getCustomerDetails(id);
      setCustomer(data as CustomerDetail);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load customer details'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    let active = true;
    adminService
      .getCustomerDetails(id)
      .then((data) => {
        if (!active) return;
        setCustomer(data as CustomerDetail);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load customer details'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const toggleStatus = async () => {
    if (!customer) return;
    const next: UserStatus = customer.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await adminService.updateCustomer(customer.id, { status: next });
      toast.success(`Customer ${next.toLowerCase()}`);
      void loadDetail();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading customer profile..." />;
  if (error || !customer) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/admin/customers')} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back to Customers
        </Button>
        <ErrorState message={error || 'Customer not found'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/admin/customers')}
        leftIcon={<ArrowLeft className="h-4 w-4" />}
      >
        Back to Customers
      </Button>

      <Card elevated className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-[#F8FAFC]">
              {customer.firstName} {customer.lastName}
            </h1>
            <Badge tone={customer.status === 'ACTIVE' ? 'green' : 'amber'}>{customer.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-[#94A3B8]">
            {customer.email} {customer.phoneNumber ? `· ${customer.phoneNumber}` : ''}
          </p>
        </div>

        <Button
          variant={customer.status === 'ACTIVE' ? 'danger' : 'success'}
          onClick={() => void toggleStatus()}
        >
          {customer.status === 'ACTIVE' ? 'Suspend Customer' : 'Reactivate Customer'}
        </Button>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {customer.accounts.map((acc) => (
          <Card key={acc.id} className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <Landmark className="h-5 w-5 text-[#38BDF8]" />
                <div>
                  <p className="text-sm font-semibold text-[#F8FAFC]">{acc.accountType}</p>
                  <p className="font-mono-tabular text-xs text-[#94A3B8]">{acc.accountNumber}</p>
                </div>
              </div>
              <Badge tone={acc.status === 'ACTIVE' ? 'green' : 'red'}>{acc.status}</Badge>
            </div>

            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums">
              {formatCurrency(acc.currentBalanceCents, acc.currency)}
            </p>

            <div className="space-y-2 border-t border-[rgba(148,163,184,0.12)] pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Linked ATM Cards ({acc.cards.length})
              </p>
              {acc.cards.map((card) => (
                <div
                  key={card.id}
                  className="flex items-center justify-between rounded-xl bg-[#0D1628] px-3 py-2 text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-mono-tabular text-[#F8FAFC]">
                    <CreditCard className="h-3.5 w-3.5 text-[#38BDF8]" />
                    {card.maskedNumber}
                  </span>
                  <Badge tone={card.status === 'ACTIVE' ? 'green' : 'red'}>{card.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
