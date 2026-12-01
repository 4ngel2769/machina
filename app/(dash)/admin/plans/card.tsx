/** Plans card: preset rates, bandwidth quotas, custom-plan drop. */

'use client';

import { useEffect, useState } from 'react';
import type { Plan } from '../types';
import { Panel } from '@/app/ui/shell';

type Post = (body: object, label?: string) => Promise<void>;

/** One plan row plus its bandwidth-quota save and custom-plan drop. */
function PlanRow({ plan, post, usedBy }: { plan: Plan; post: Post; usedBy: number }) {
  const [bw, setBw] = useState(String(plan.bandwidthGb ?? 0));
  useEffect(() => { setBw(String(plan.bandwidthGb ?? 0)); }, [plan.bandwidthGb]);
  return (
    <tr>
      <td className="strong">
        {plan.name}
        {plan.custom ? <span className="tag violet" title="one-off spec — not offered in the catalog" style={{ marginLeft: 6 }}>custom</span> : null}
      </td>
      <td className="num">{plan.vcpu}</td>
      <td className="num">{plan.ramMb / 1024}GB</td>
      <td className="num">{plan.diskGb}GB</td>
      <td className="num">{(plan.hourlyRateCents / 100).toFixed(2)}</td>
      <td className="num">{Math.round(plan.monthlyCapMin / 60)}h</td>
      <td>
        <input className="mono" style={{ width: 70 }} value={bw} onChange={(event) => setBw(event.target.value)} />
      </td>
      <td>
        <div className="snapacts">
          <button onClick={() => {
            const bandwidthGb = parseFloat(bw);
            if (Number.isFinite(bandwidthGb) && bandwidthGb >= 0) void post({ op: 'setPlan', planId: plan.id, bandwidthGb }, `plan ${plan.name} quota`);
          }}>save</button>
          {plan.custom && (
            <button
              disabled={usedBy > 0}
              title={usedBy > 0 ? `${usedBy} instance(s) use it` : 'delete this custom plan'}
              onClick={() => { if (confirm(`delete plan ${plan.name}?`)) void post({ op: 'deletePlan', planId: plan.id }, 'delete plan'); }}
              style={{ color: 'var(--danger, #f87171)' }}
            >drop</button>
          )}
        </div>
      </td>
    </tr>
  );
}

export function PlansCard({ plans, planUsage, post }: {
  plans: Plan[]; planUsage: Record<string, number>; post: Post;
}) {
  const custom = plans.filter((plan) => plan.custom).length;
  return (
    <Panel title="Plans" sub="rates, caps and monthly bandwidth quotas">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>name</th><th>vcpu</th><th>ram</th><th>disk</th><th>$/h</th><th>cap/h</th><th>bw GB/mo</th><th /></tr></thead>
            <tbody>
              {plans.map((plan) => (
                <PlanRow key={plan.id} plan={plan} post={post} usedBy={planUsage[plan.id] ?? 0} />
              ))}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot">
          <span><strong>{plans.length}</strong> plans</span>
          <span><strong>{custom}</strong> custom</span>
        </div>
      </div>
    </Panel>
  );
}
