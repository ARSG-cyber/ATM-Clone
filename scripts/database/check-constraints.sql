-- PostgreSQL CHECK constraints for financial integrity
-- Applied alongside Prisma schema migration

ALTER TABLE accounts
  ADD CONSTRAINT chk_accounts_non_negative_balance CHECK (current_balance >= 0);

ALTER TABLE atm_cards
  ADD CONSTRAINT chk_atm_cards_expiry_month CHECK (expiry_month BETWEEN 1 AND 12),
  ADD CONSTRAINT chk_atm_cards_failed_attempts CHECK (failed_pin_attempts >= 0);

ALTER TABLE transactions
  ADD CONSTRAINT chk_transactions_positive_amount CHECK (amount > 0);

ALTER TABLE ledger_entries
  ADD CONSTRAINT chk_ledger_entries_positive_amount CHECK (amount > 0);

ALTER TABLE transfers
  ADD CONSTRAINT chk_transfers_positive_amount CHECK (amount > 0),
  ADD CONSTRAINT chk_transfers_distinct_accounts CHECK (sender_account_id <> receiver_account_id);

ALTER TABLE transaction_limits
  ADD CONSTRAINT chk_limits_positive CHECK (
    max_withdrawal_per_transaction > 0 AND
    max_daily_withdrawal > 0 AND
    max_daily_transfer > 0 AND
    max_deposit_per_transaction > 0
  );
