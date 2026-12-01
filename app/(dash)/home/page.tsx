/**
 * Overview. One /api/home/summary poll carries instances with joined plan
 * specs, sparklines, balance, accrued charges and pending requests.
 *
 * The page is a presentation layer over that payload: every number shown here
 * comes from the feed, and the only derived values are counts and sums of it.
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { StatusCue } from '@/app/ui/status';
import { DataGate } from '@/app/ui/datagate';
import { Skeleton, useMinVisible } from '@/app/ui/loaders';
import { ArrowRightIcon } from '@/app/ui/icons';
import { BarChart, Breakdown, Kpi, KpiGrid, PageHeader, Panel, Sparkline } from '@/app/ui/shell';
import { ignore } from '@/lib/core/ignore';

type Sample = { ts: number; running: number; weight: number };
type Inst = {
  id: string; name: string; status: string; planId: string; ip: string;
  createdAt: number; rateHourlyCents: number; planName: string;
  vcpu: number; ramMb: number; spark: Sample[];
};
type Summary = {
  instances: Inst[];
  balanceCents: number | null;
  pendingRequests: number;
  accruedCents: number;
  accruedHours: number;
};

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

function activityBars(insts: Inst[]) {
  const longest = insts.reduce((max, inst) => Math.max(max, inst.spark.length), 0);
  const from = Math.max(0, longest - 12);
  const bars: { label: string; value: number; hot?: boolean }[] = [];
  for (let index = from; index < longest; index++) {
    let load = 0;
    for (const inst of insts) {
      const sample = inst.spark[index];
      if (sample?.running) load += sample.weight * 100;
    }
    bars.push({
      label: index === longest - 1 ? 'now' : String(index - from + 1),
      value: Math.round(load),
      hot: index === longest - 1,
    });
  }
  return bars;
}

function statusBreakdown(insts: Inst[]) {
  const count = (match: (status: string) => boolean) => insts.filter((inst) => match(inst.status)).length;
  return [
    { label: 'running', value: count((s) => s === 'running'), color: 'accent' as const },
    { label: 'stopped', value: count((s) => s === 'stopped'), color: 'amber' as const },
    { label: 'provisioning', value: count((s) => s === 'provisioning' || s === 'queued' || s === 'starting'), color: 'blue' as const },
    { label: 'failed', value: count((s) => s === 'error' || s === 'failed'), color: 'red' as const },
  ].filter((row) => row.value > 0);
}

function InstanceTable({ insts }: { insts: Inst[] }) {
  return (
    <div className="tablewrap">
      <div className="dtable-wrap">
        <table className="dtable">
          <thead>
            <tr>
              <th>instance</th>
              <th>status</th>
              <th>plan</th>
              <th>specs</th>
              <th>address</th>
              <th>rate</th>
              <th>activity</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {insts.map((instance) => (
              <tr key={instance.id}>
                <td className="strong">{instance.name}</td>
                <td><span className="chipset"><StatusCue status={instance.status} /><span className="tag">{instance.status}</span></span></td>
                <td><span className="tag violet">{instance.planName}</span></td>
                <td className="num">{instance.vcpu}v / {instance.ramMb}MB</td>
                <td className="num">{instance.ip}</td>
                <td className="num">${(instance.rateHourlyCents / 100).toFixed(2)}/h</td>
                <td><Sparkline values={instance.spark.map((s) => (s.running ? s.weight * 100 : 0))} label={`${instance.name} load`} /></td>
                <td><Link href={`/instances/${instance.id}`} className="link-arrow" style={{ fontSize: 11, color: 'var(--accent)' }}>open <ArrowRightIcon size={11} /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="dtable-foot">
        <span>{insts.length} instances in view</span>
        <span>total hourly <strong>{money(insts.reduce((sum, inst) => sum + inst.rateHourlyCents, 0))}</strong></span>
      </div>
    </div>
  );
}

/** The four headline numbers; each is a sum or count of the summary feed. */
function OverviewKpis({ summary, insts, accrued }: {
  summary: Summary | null; insts: Inst[]; accrued: number;
}) {
  const running = insts.filter((instance) => instance.status === 'running').length;
  const stopped = insts.filter((instance) => instance.status === 'stopped').length;
  return (
    <KpiGrid>
      <Kpi
        label="balance"
        value={summary?.balanceCents != null ? money(summary.balanceCents) : '—'}
        note={accrued > 0 ? <span>{money(accrued)} accrued · {summary!.accruedHours}h pending</span> : <span>no pending charges</span>}
      />
      <Kpi label="running" value={<>{running}<span className="muted" style={{ fontSize: 13 }}> / {insts.length}</span></>} note="active VMs" />
      <Kpi label="stopped" value={stopped} note="available to start" />
      <Kpi label="pending requests" value={summary?.pendingRequests ?? 0} note="awaiting approval" />
    </KpiGrid>
  );
}

/** Aggregate load bars beside the fleet status breakdown. */
function ComputePanel({ insts }: { insts: Inst[] }) {
  const bars = activityBars(insts);
  const rows = statusBreakdown(insts);
  return (
    <Panel
      title="Compute activity"
      value={`${Math.round(bars.reduce((sum, bar) => sum + bar.value, 0))}%`}
      sub="aggregate load across all instances · recent samples"
      split
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'end' }}>
        <div>
          <div className="chartlabel">load by sample</div>
          {insts.length > 0 ? <BarChart bars={bars} /> : <div className="muted" style={{ fontSize: 12 }}>no samples yet</div>}
        </div>
        <div>
          <div className="chartlabel">fleet status</div>
          {rows.length > 0
            ? <Breakdown rows={rows} />
            : <div className="muted" style={{ fontSize: 12 }}>no instances yet</div>}
        </div>
      </div>
    </Panel>
  );
}

export default function HomePage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const ready = useMinVisible(400);
  const pending = loading || !ready;

  const load = useCallback(async () => {
    const response = await fetch('/api/home/summary', { cache: 'no-store' })
      .catch(ignore('summary fetch failure leaves the page stale'));
    if (response?.ok) setSummary(await response.json());
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const timer = setInterval(() => void load(), 10000); return () => clearInterval(timer); }, [load]);

  const insts = summary?.instances ?? [];
  const accrued = summary?.accruedCents ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="workspace / overview"
        title="Overview"
        live
        meta="blade · production · refreshed every 10s"
        actions={<Link href="/instances" className="link-arrow" style={{ fontSize: 12, color: 'var(--accent)' }}>all instances <ArrowRightIcon size={12} /></Link>}
      />

      <OverviewKpis summary={summary} insts={insts} accrued={accrued} />
      <ComputePanel insts={insts} />

      <Panel title="Your VMs" sub="live state from the hypervisor">
        <DataGate
          data={summary} loading={pending && insts.length === 0}
          isEmpty={() => insts.length === 0}
          emptyIcon="server" emptyText="no VMs yet — request one from the instances page"
          emptyAction={<Link href="/instances" className="link-arrow" style={{ fontSize: 12, color: 'var(--accent)' }}>go to instances <ArrowRightIcon size={12} /></Link>}
          skeleton={<div style={{ padding: '18px 0' }}><Skeleton h={10} w="60%" /><Skeleton h={10} w="40%" style={{ marginTop: 10 }} /></div>}
        >
          {() => <InstanceTable insts={insts} />}
        </DataGate>
      </Panel>
    </>
  );
}
