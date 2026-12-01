/** Title bar, power controls and the live counters for one host VM. */

'use client';

import Link from 'next/link';
import { ArrowLeftIcon } from '@/app/ui/icons';
import { Kpi, KpiGrid, PageHeader } from '@/app/ui/shell';
import { bytes } from '../shared';
import type { Detail, Live, Op } from './types';

/** resume when paused, pause otherwise. */
function pauseAction(state: string): 'resume' | 'pause' {
  return state === 'paused' ? 'resume' : 'pause';
}

/** libvirt's pausable states. */
function canPause(state: string): boolean {
  return state === 'running' || state === 'paused';
}

function VmMeta({ vm, running }: { vm: Detail; running: boolean }) {
  const owner = vm.owner ? vm.owner.name : 'unknown';
  const origin = vm.system ? 'system domain' : `machina · ${owner}`;
  const vnc = vm.vnc ? ` · vnc :${vm.vnc}` : '';
  const spice = vm.spice ? ` · spice :${vm.spice.port}` : '';
  return (
    <span>
      <span className="chipset">
        <span className={`tag ${running ? 'green' : 'amber'}`}>{vm.state}</span>
      </span>
      {' · '}{vm.osType || 'hvm'} {vm.arch} · {vm.machineType || 'pc'} · {vm.firmware.toUpperCase()}
      {' · '}{origin}{vnc}{spice}
    </span>
  );
}

function PowerBar({ vm, running, busy, op }: {
  vm: Detail; running: boolean; busy: string; op: Op;
}) {
  const flip = running ? 'shutdown' : 'start';
  const pause = pauseAction(vm.state);
  const forceOff = () => {
    if (confirm(`force power off ${vm.name}? this is a hard stop.`)) void op({ op: 'power', action: 'destroy' }, 'destroy');
  };
  return (
    <div className="row">
      <button className="primary" disabled={!!busy} onClick={() => op({ op: 'power', action: flip }, flip)}>
        {flip}
      </button>
      <button disabled={!running || !!busy} onClick={() => op({ op: 'power', action: 'reboot' }, 'reboot')}>reboot</button>
      <button disabled={!running || !!busy} onClick={() => op({ op: 'power', action: 'reset' }, 'reset')}>reset</button>
      <button disabled={!canPause(vm.state) || !!busy}
        onClick={() => op({ op: 'power', action: pause }, pause)}>
        {pause}
      </button>
      <button disabled={!running || !!busy} style={{ color: 'var(--danger, #f87171)' }} onClick={forceOff}>
        power off
      </button>
      <Link href="/host" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ArrowLeftIcon size={13} /> host</Link>
    </div>
  );
}

export function VmHeader({ vm, running, busy, op }: {
  vm: Detail; running: boolean; busy: string; op: Op;
}) {
  return (
    <PageHeader
      eyebrow="libvirt domain"
      title={vm.name}
      meta={<VmMeta vm={vm} running={running} />}
      actions={<PowerBar vm={vm} running={running} busy={busy} op={op} />}
    />
  );
}

/** vCPU count with the hot-plug maximum when it differs. */
function vcpuText(vm: Detail): string {
  const shown = vm.vcpu || '—';
  const max = vm.vcpuMax && vm.vcpuMax !== vm.vcpu ? ` / ${vm.vcpuMax}` : '';
  return `${shown}${max}`;
}

function ramText(vm: Detail, live: Live | undefined): string {
  const memMb = live ? live.memMb : vm.memMb;
  return `${(memMb / 1024).toFixed(1)} GB`;
}

function blocksText(live: Live | undefined): string {
  if (!live) return '—';
  return `${bytes(live.blocks.reduce((total, block) => total + block.rdBytes + block.wrBytes, 0))} total`;
}

function netsText(live: Live | undefined): string {
  if (!live) return '—';
  return `${bytes(live.nets.reduce((total, net) => total + net.rxBytes + net.txBytes, 0))} total`;
}

export function VmStats({ vm, live, cpuPct }: {
  vm: Detail; live: Live | undefined; cpuPct: number;
}) {
  return (
    <KpiGrid>
      <Kpi label="vCPU" value={vcpuText(vm)} />
      <Kpi label="RAM" value={ramText(vm, live)} />
      <Kpi label="cpu now" value={`${cpuPct.toFixed(0)}%`} />
      <Kpi label="disk io" value={blocksText(live)} />
      <Kpi label="net" value={netsText(live)} />
      <Kpi label="autostart" value={vm.autostart ? 'on' : 'off'} />
    </KpiGrid>
  );
}
