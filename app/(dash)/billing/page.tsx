/**
 * Billing page: balance, ledger history and hourly usage.
 */
'use client';

import { PageHeader } from '@/app/ui/shell';
import { BalanceCard, ForecastCard, LedgerCard, PasswordCard } from './cards';
import { useBilling } from './use';

export default function BillingPage() {
  const billing = useBilling();

  return (
    <>
      <PageHeader
        eyebrow="workspace / billing"
        title="Billing"
        meta="balance, usage forecast, ledger, credentials"
      />

      <BalanceCard billing={billing} />
      <ForecastCard billing={billing} />
      <PasswordCard billing={billing} />
      <LedgerCard billing={billing} />
    </>
  );
}
