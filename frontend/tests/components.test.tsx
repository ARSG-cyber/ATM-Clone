import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AtmCardPreview } from '@/components/atm/AtmCardPreview';
import { BalanceCard } from '@/components/atm/BalanceCard';
import { TransactionStatusBadge } from '@/components/atm/TransactionStatusBadge';

describe('ATM UI components', () => {
  it('renders AtmCardPreview with masked card number and status', () => {
    render(
      <AtmCardPreview
        cardholderName="Alice Morgan"
        maskedNumber="•••• •••• •••• 0001"
        cardType="CHECKING"
        expiryMonth={12}
        expiryYear={2029}
        status="ACTIVE"
        balanceCents={485000}
      />,
    );

    expect(screen.getByText('Alice Morgan')).toBeInTheDocument();
    expect(screen.getByText('•••• •••• •••• 0001')).toBeInTheDocument();
    expect(screen.getByText('12/29')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
    expect(screen.getByText('$4,850.00')).toBeInTheDocument();
  });

  it('renders BalanceCard with formatted minor-unit currency', () => {
    render(
      <BalanceCard
        title="Available Balance"
        amountCents={125050}
        subtitle="Checking account"
      />,
    );

    expect(screen.getByText('Available Balance')).toBeInTheDocument();
    expect(screen.getByText('$1,250.50')).toBeInTheDocument();
  });

  it('renders TransactionStatusBadge labels accurately', () => {
    const { rerender } = render(<TransactionStatusBadge status="COMPLETED" />);
    expect(screen.getByText('Completed')).toBeInTheDocument();

    rerender(<TransactionStatusBadge status="REVERSED" />);
    expect(screen.getByText('Reversed')).toBeInTheDocument();
  });
});
