/**
 * Account page: profile, password change, data export and self-deletion.
 */
'use client';

import { PageHeader } from '@/app/ui/shell';
import { DeletionCard, PasswordCard, ProfileCard, RequestsCard } from './cards';
import { NetworkCard } from './network';
import { useAccount } from './use';

export default function AccountPage() {
  const account = useAccount();

  return (
    <>
      <PageHeader
        eyebrow="workspace / account"
        title="Account"
        meta="profile, credentials, data"
      />

      <ProfileCard account={account} />
      <NetworkCard />
      <PasswordCard account={account} />
      <RequestsCard account={account} />
      <DeletionCard account={account} />
    </>
  );
}
