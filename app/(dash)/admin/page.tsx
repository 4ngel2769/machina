/**
 * Admin overview: the numbers that need eyes first, then the newest audit
 * entries. Everything actionable lives on its own sub-page — this page is a
 * glance, not a workbench.
 */
'use client';

import Link from 'next/link';
import { useAdminOverview } from './use';
import { Empty } from '@/app/ui/loaders';
import { Kpi, KpiGrid, PageHeader, Panel } from '@/app/ui/shell';
import type { Aud } from './types';

function Metric({ label, value, href }: { label: string; value: string | number; href?: string }) {
  return (
    <Kpi
      label={label}
      value={href
        ? <Link href={href} className="link-arrow" style={{ color: 'inherit' }}>{value}</Link>
        : value}
    />
  );
}

function pendingReqs(reqs: { status: string }[]) {
  return reqs.filter((request) => request.status === 'pending').length;
}

function AuditPreview({ aud }: { aud: Aud[] }) {
  return (
    <Panel
      title="Recent activity"
      sub="newest entries from the audit log"
      actions={<Link href="/admin/audit" className="link-arrow" style={{ fontSize: 12, color: 'var(--accent)' }}>full audit log →</Link>}
    >
      {aud.length === 0 ? <Empty icon="file-text" text="no audit entries" /> : (
        <div className="tablewrap">
          <div className="dtable-wrap">
            <table className="dtable">
              <thead>
                <tr><th>when</th><th>actor</th><th>action</th><th>target</th></tr>
              </thead>
              <tbody>
                {aud.map((entry) => (
                  <tr key={entry.id}>
                    <td className="num">{new Date(entry.ts).toLocaleString()}</td>
                    <td>{entry.actorName ?? '—'}</td>
                    <td>{entry.action}</td>
                    <td className="num">{entry.target ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="dtable-foot">
            <span><strong>{aud.length}</strong> entries in view</span>
          </div>
        </div>
      )}
    </Panel>
  );
}

export default function AdminPage() {
  const admin = useAdminOverview();
  const host = admin.quotas?.host;

  return (
    <>
      <PageHeader
        eyebrow="admin / overview"
        title="Admin"
        meta="platform at a glance — manage details from the admin section"
      />

      <KpiGrid>
        <Metric label="accounts" value={admin.users.length} href="/admin/users" />
        <Metric label="plans" value={admin.plans.length} href="/admin/plans" />
        <Metric label="images" value={admin.imgs.length} href="/admin/images" />
        <Metric label="pending requests" value={pendingReqs(admin.reqs)} href="/admin/requests" />
        <Metric label="deletion requests" value={pendingReqs(admin.delReqs)} href="/admin/requests" />
        {host && (
          <Kpi
            label="host capacity"
            value={`${host.committed.running} running · ${Math.round(host.committed.memoryMb / 1024)}GB RAM · ${host.committed.diskGb}GB disk`}
          />
        )}
      </KpiGrid>

      <AuditPreview aud={admin.aud} />
    </>
  );
}
