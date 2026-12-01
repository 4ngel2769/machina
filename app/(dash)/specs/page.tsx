/**
 * Plan catalogue: the spec tiers a user can rent.
 */
'use client';

import { useEffect, useState } from 'react';
import { DataGate } from '@/app/ui/datagate';
import { Skeleton, useMinVisible } from '@/app/ui/loaders';
import { PageHeader, Panel } from '@/app/ui/shell';

type Plan = { id: string; name: string; vcpu: number; ramMb: number; diskGb: number; hourlyRateCents: number; bandwidthGb: number; monthlyCapMin: number };

export default function SpecsPage() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const ready = useMinVisible(400);

  useEffect(() => {
    fetch('/api/catalog', { cache: 'no-store' })
      .then((catalogResponse) => (catalogResponse.ok ? catalogResponse.json() : null))
      .then((catalog) => setPlans(catalog?.plans ?? []))
      .catch(() => setPlans([]));
  }, []);

  const formatGigabytes = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(mb % 1024 === 0 ? 0 : 1)} GB` : `${mb} MB`);
  const loading = !ready || plans === null;

  return (
    <>
      <PageHeader
        eyebrow="workspace / catalogue"
        title="Specs"
        meta="what you get on every plan, smallest to largest"
      />

      <Panel title="Plan catalogue">
        <div className="tablewrap">
          <div className="dtable-wrap">
            <table className="dtable">
              <thead>
                <tr><th>plan</th><th>vCPU</th><th>RAM</th><th>disk</th><th>network</th><th>rate</th><th>monthly cap</th></tr>
              </thead>
              <tbody>
                <DataGate
                  data={plans} loading={loading}
                  isEmpty={(rows) => rows.length === 0}
                  emptyIcon="layers" emptyText="no plans published yet"
                  skeleton={(
                    <>
                      {Array.from({ length: 4 }).map((_, n) => (
                        <tr key={n}>
                          {Array.from({ length: 7 }).map((__, cell) => (
                            <td key={cell}><Skeleton w={cell === 0 ? '60%' : '70%'} h={10} /></td>
                          ))}
                        </tr>
                      ))}
                    </>
                  )}
                >
                  {(rows) => rows.map((plan) => (
                    <tr key={plan.id}>
                      <td className="strong"><span className="tag violet">{plan.name}</span></td>
                      <td className="num">{plan.vcpu}</td>
                      <td className="num">{formatGigabytes(plan.ramMb)}</td>
                      <td className="num">{plan.diskGb} GB</td>
                      <td className="num">{plan.bandwidthGb} GB/mo</td>
                      <td className="num" style={{ color: 'var(--accent)' }}>${(plan.hourlyRateCents / 100).toFixed(2)}/h</td>
                      <td className="num muted">{plan.monthlyCapMin} min</td>
                    </tr>
                  ))}
                </DataGate>
              </tbody>
            </table>
          </div>
          {plans !== null && (
            <div className="dtable-foot"><span><strong>{plans.length}</strong> plans available</span></div>
          )}
        </div>
      </Panel>

      <Panel title="Included on every VM">
        <div className="grid2" style={{ gap: 14 }}>
          <div>
            <div className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
              · a dedicated private IP, reachable only from your console<br />
              · a root password and optional SSH key injection<br />
              · web terminal (SSH over a secured relay) and a VNC console<br />
              · hourly metering from your credit balance<br />
              · automatic suspension when your balance hits zero
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
              · outbound bandwidth is metered and throttled at the plan quota<br />
              · guests are isolated: no route to the host or to other VMs<br />
              · instances can be requested by you and approved by an admin
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Billing">
        <div className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
          You are billed per hour of running time against an internal credit balance. An admin tops you up;
          when the balance reaches zero your instances are suspended (not deleted) until it is topped up again.
          See the <a href="/terms" style={{ color: 'var(--accent)' }}>terms</a> and <a href="/privacy" style={{ color: 'var(--accent)' }}>privacy policy</a>.
        </div>
      </Panel>
    </>
  );
}
