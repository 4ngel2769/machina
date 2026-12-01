/**
 * Admin audit log.
 */
'use client';

import { AuditCard } from './card';
import { useAdminAudit } from '../use';
import { PageHeader } from '@/app/ui/shell';

export default function AdminAuditPage() {
  const admin = useAdminAudit();

  return (
    <>
      <PageHeader
        eyebrow="admin / audit"
        title="Audit"
        meta="every admin action, newest first"
      />
      <AuditCard aud={admin.aud} auditOffset={admin.auditOffset} setAuditOffset={admin.setAuditOffset} auditTotal={admin.auditTotal} />
    </>
  );
}
