/**
 * Admin queues: instance requests and account-deletion requests.
 */
'use client';

import { DeletionsCard, RequestsCard } from './cards';
import { useAdminRequests } from '../use';
import { PageHeader } from '@/app/ui/shell';

export default function AdminRequestsPage() {
  const admin = useAdminRequests();

  return (
    <>
      <PageHeader
        eyebrow="admin / queues"
        title="Requests"
        meta="instance and deletion queues awaiting review"
      />
      <RequestsCard reqs={admin.reqs} reload={admin.load} />
      <DeletionsCard delReqs={admin.delReqs} reload={admin.load} />
    </>
  );
}
