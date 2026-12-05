import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { AtmCardPreview } from '@/components/atm/AtmCardPreview';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { accountService } from '@/services/accountService';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import type { AtmCard } from '@/types';

export function CardsPage() {
  const user = useAuthStore((s) => s.user);
  const [cards, setCards] = useState<AtmCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCards = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await accountService.getMyCards();
      setCards(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load ATM cards'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    accountService
      .getMyCards()
      .then((data) => {
        if (!active) return;
        setCards(data);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load ATM cards'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">My ATM Cards</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            View masked virtual ATM cards linked to your simulated accounts.
          </p>
        </div>
        <Link to="/change-pin">
          <Button leftIcon={<KeyRound className="h-4 w-4" />}>Change ATM PIN</Button>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCards()} />
      ) : cards.length === 0 ? (
        <EmptyState
          title="No ATM cards issued"
          description="Ask an administrator to issue a simulated ATM card for your account."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {cards.map((card) => (
            <div key={card.id} className="space-y-3">
              <AtmCardPreview
                cardholderName={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
                maskedNumber={card.maskedNumber}
                cardType={card.account?.accountType}
                expiryMonth={card.expiryMonth}
                expiryYear={card.expiryYear}
                status={card.status}
                balanceCents={card.account?.currentBalanceCents}
              />
              <Card className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-[#94A3B8]">
                  <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                  <span>
                    Linked Account:{' '}
                    <span className="font-mono-tabular text-[#F8FAFC]">
                      {card.account?.accountNumber}
                    </span>
                  </span>
                </div>
                <Badge tone={card.status === 'ACTIVE' ? 'green' : 'red'}>
                  Failed PINs: {card.failedPinAttempts ?? 0}
                </Badge>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
