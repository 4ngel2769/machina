/** Stats tab: docker stats --no-stream, polled every 4s while visible. */
'use client';

import { Kpi, KpiGrid } from '@/app/ui/shell';
import { bytes } from '@/app/ui/host/shared';
import type { ContainerStats } from './types';

function num(value: number | null, suffix = ''): string {
  return value == null ? '—' : `${value}${suffix}`;
}

function mb(value: number | null): string {
  return value == null ? '—' : `${value} MB`;
}

function MemBar({ stats }: { stats: ContainerStats }) {
  if (stats.memMb == null || stats.memLimitMb == null || stats.memLimitMb <= 0) return null;
  const pct = Math.min(100, (stats.memMb / stats.memLimitMb) * 100);
  const hot = stats.memPct != null && stats.memPct > 85;
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ height: 6, background: 'var(--surface-2)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`,
          background: hot ? 'var(--danger)' : 'var(--accent)',
          transition: 'width .4s ease',
        }} />
      </div>
      <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
        {bytes(stats.memMb * 1048576)} of {bytes(stats.memLimitMb * 1048576)}
      </div>
    </div>
  );
}

export function StatsPanel({ stats, err }: { stats: ContainerStats | null; err: string }) {
  if (!stats) return <div className="muted">{err || 'sampling…'}</div>;
  return (
    <div>
      <KpiGrid>
        <Kpi label="cpu" value={num(stats.cpuPct, '%')} />
        <Kpi label="memory" value={mb(stats.memMb)} note={stats.memLimitMb ? `of ${stats.memLimitMb} MB` : undefined} />
        <Kpi label="memory used" value={stats.memPct == null ? '—' : `${stats.memPct.toFixed(0)}%`} note="of limit" />
        <Kpi label="network rx" value={mb(stats.netRxMb)} />
        <Kpi label="network tx" value={mb(stats.netTxMb)} />
        <Kpi label="block read" value={mb(stats.blockReadMb)} />
        <Kpi label="block write" value={mb(stats.blockWriteMb)} />
        <Kpi label="pids" value={num(stats.pids)} />
      </KpiGrid>
      <MemBar stats={stats} />
      {err && <div className="muted" style={{ marginTop: 8, fontSize: 12 }}>last sample failed: {err}</div>}
    </div>
  );
}
