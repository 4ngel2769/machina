/**
 * Admin plans: preset rates and per-plan bandwidth quotas.
 */
'use client';

import { PlansCard } from './card';
import { useAdminPlans } from '../use';
import { PageHeader } from '@/app/ui/shell';

export default function AdminPlansPage() {
  const admin = useAdminPlans();

  return (
    <>
      <PageHeader
        eyebrow="admin / catalog"
        title="Plans"
        meta="rates, caps and monthly bandwidth quotas"
      />
      <PlansCard plans={admin.plans} planUsage={admin.planUsage} post={admin.post} />
    </>
  );
}
