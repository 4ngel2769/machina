/**
 * Dense instance table — the CRM-style counterpart to the card grid.
 * Same data and same actions; only the presentation differs.
 */
'use client';

import Link from 'next/link';
import { StatusCue } from '@/app/ui/status';
import { Ring } from '@/app/ui/loaders';
import { Sparkline } from '@/app/ui/shell';
import type { Inst, Sample } from './types';
import type { useInstancesPage } from './use';

type Page = ReturnType<typeof useInstancesPage>;

function Actions({ instance, page, isAdmin }: { instance: Inst; page: Page; isAdmin: boolean }) {
  const job = instance.activeJob;
  const busyJob = job && (job.status === 'running' || job.status === 'queued');
  return (
    <span className="chipset">
      <Link href={`/instances/${instance.id}`} className="tag green">open</Link>
      {instance.status === 'running' && <button onClick={() => void page.act(instance.id, 'stop')} disabled={page.busy} style={{ padding: '2px 8px', fontSize: 11 }}>stop</button>}
      {instance.status === 'stopped' && <button onClick={() => void page.act(instance.id, 'start')} disabled={page.busy} style={{ padding: '2px 8px', fontSize: 11 }}>start</button>}
      {instance.status === 'error' && <button onClick={() => void page.act(instance.id, 'retry')} disabled={page.busy} style={{ padding: '2px 8px', fontSize: 11, display: 'inline-flex', gap: 5, alignItems: 'center' }}><Ring size={10} /> retry</button>}
      {busyJob && <span className="muted pulse-live" style={{ fontSize: 10 }}>{job!.type.replace('instance.', '')}…</span>}
      {isAdmin && <button className="danger" onClick={() => { if (confirm(`delete ${instance.name}?`)) void page.act(instance.id, 'delete'); }} disabled={page.busy} style={{ padding: '2px 8px', fontSize: 11 }}>delete</button>}
    </span>
  );
}

function GroupCell({ instance, page }: { instance: Inst; page: Page }) {
  const group = page.groups.groups[instance.id] ?? '';
  return (
    <select
      value={group}
      onChange={(event) => page.groups.assign(instance.id, event.target.value || null)}
      aria-label={`group for ${instance.name}`}
      style={{ width: 'auto', minWidth: 90, padding: '3px 26px 3px 7px', fontSize: 11 }}
    >
      <option value="">—</option>
      {page.groups.groupNames.map((name) => <option key={name} value={name}>{name}</option>)}
    </select>
  );
}

function ActivityCell({ instance, series }: { instance: Inst; series: Sample[] }) {
  const values = series.length > 1 ? series.map((sample) => sample.cpu) : [];
  if (values.length > 1) return <Sparkline values={values} label={`${instance.name} CPU`} />;
  return <span className="muted" style={{ fontSize: 10 }}>{instance.status === 'running' ? 'collecting…' : 'off'}</span>;
}

function InstanceRow({ instance, page, isAdmin, selected, onToggle }: {
  instance: Inst; page: Page; isAdmin: boolean;
  selected: Set<string>; onToggle: (id: string) => void;
}) {
  const plan = page.plans.find((candidate) => candidate.id === instance.planId);
  const series: Sample[] = page.spark[instance.id] ?? [];
  return (
    <tr>
      <td><input type="checkbox" checked={selected.has(instance.id)} onChange={() => onToggle(instance.id)} aria-label={`select ${instance.name}`} /></td>
      <td className="strong">{instance.name}</td>
      <td><span className="chipset"><StatusCue status={instance.status} jobType={instance.activeJob?.type} /><span className="tag">{instance.status}</span></span></td>
      <td><PlanCell instance={instance} planName={plan?.name} /></td>
      <td><GroupCell instance={instance} page={page} /></td>
      <td className="num">{instance.vcpu ?? plan?.vcpu}v · {instance.ramMb ?? plan?.ramMb}MB · {instance.diskGb ?? plan?.diskGb}GB</td>
      <td className="num">{instance.ip}</td>
      <td className="num">${(instance.rateHourlyCents / 100).toFixed(2)}/h</td>
      <td><ActivityCell instance={instance} series={series} /></td>
      <td><Actions instance={instance} page={page} isAdmin={isAdmin} /></td>
    </tr>
  );
}

function PlanCell({ instance, planName }: { instance: Inst; planName?: string }) {
  return (
    <span className="chipset">
      <span className="tag violet">{instance.planName ?? planName}</span>
      {instance.custom === 1 && <span className="tag amber">custom</span>}
    </span>
  );
}

export function InstanceTable({ page, isAdmin, insts, selected, onToggle }: {
  page: Page; isAdmin: boolean; insts: Inst[];
  selected: Set<string>; onToggle: (id: string) => void;
}) {
  const hourly = insts.reduce((sum, inst) => sum + inst.rateHourlyCents, 0);

  return (
    <div className="tablewrap">
      <div className="dtable-wrap">
        <table className="dtable">
          <thead>
            <tr>
              <th style={{ width: 28 }} />
              <th>instance</th>
              <th>status</th>
              <th>plan</th>
              <th>group</th>
              <th>specs</th>
              <th>address</th>
              <th>rate</th>
              <th>activity</th>
              <th>actions</th>
            </tr>
          </thead>
          <tbody>
            {insts.map((instance) => (
              <InstanceRow
                key={instance.id}
                instance={instance}
                page={page}
                isAdmin={isAdmin}
                selected={selected}
                onToggle={onToggle}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="dtable-foot">
        <span>{insts.length} instances in view</span>
        <span>hourly <strong>${(hourly / 100).toFixed(2)}</strong></span>
        <span><strong>{insts.filter((inst) => inst.status === 'running').length}</strong> running</span>
      </div>
    </div>
  );
}
