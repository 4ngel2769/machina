/**
 * Container detail page body: name, state tags, lifecycle actions, tabs.
 * Admin gating happens in page.tsx; every API call re-checks anyway.
 */
'use client';

import Link from 'next/link';
import { ArrowLeftIcon } from '@/app/ui/icons';
import { PageHeader, Panel } from '@/app/ui/shell';
import { DataGate } from '@/app/ui/datagate';
import { Skeleton } from '@/app/ui/loaders';
import { TabBar, TabBody } from './detail/tabs';
import { containerIdFromPath, TAB_LABEL, type ContainerDetail, type ContainerStats, type Tab } from './detail/types';
import { useContainerDetail } from './detail/use';

/** Lifecycle buttons for the header row. Kill is confirm-gated because SIGKILL
 *  skips the container's shutdown hook. */
function ActionRow({ detail, busy, act }: {
  detail: ContainerDetail;
  busy: string;
  act: (action: string) => Promise<void>;
}) {
  const running = detail.state === 'running';
  const paused = detail.state === 'paused';
  return (
    <div className="row">
      {running ? (
        <>
          <button disabled={!!busy} onClick={() => void act('restart')}>restart</button>
          <button className="danger" disabled={!!busy} onClick={() => void act('stop')}>stop</button>
        </>
      ) : (
        <button disabled={!!busy} onClick={() => void act('start')}>start</button>
      )}
      {paused
        ? <button disabled={!!busy} onClick={() => void act('unpause')}>unpause</button>
        : running && <button disabled={!!busy} onClick={() => void act('pause')}>pause</button>}
      {running && (
        <button className="danger" disabled={!!busy} onClick={() => {
          if (window.confirm(`kill ${detail.name}? SIGKILL — no shutdown hook runs.`)) void act('kill');
        }}>kill</button>
      )}
      {busy && <span className="muted">{busy}…</span>}
    </div>
  );
}

function HealthBadge({ detail }: { detail: ContainerDetail }) {
  if (!detail.health || detail.health === 'none') return null;
  const color = detail.health === 'healthy' ? 'green'
    : detail.health === 'starting' ? 'amber' : '';
  return (
    <span
      className={`tag ${color}`}
      style={detail.health === 'unhealthy' ? { color: 'var(--danger)', borderColor: 'var(--danger)' } : undefined}
    >
      {detail.health}
    </span>
  );
}

export default function ContainerDetailPage() {
  const id = containerIdFromPath();
  const { detail, err, busy, act, tab, setTab, stats, statsErr } = useContainerDetail(id);

  if (err && !detail) return <div className="notice err" style={{ marginTop: 26 }}>{err}</div>;

  return (
    <DataGate
      data={detail} loading={!detail}
      emptyIcon="package" emptyText="container gone"
      skeleton={<div><Skeleton w="40%" h={26} style={{ marginBottom: 8 }} /><Skeleton w="60%" h={12} /><Panel title="container"><Skeleton h={220} /></Panel></div>}
    >
      {(container) => <ContainerBody id={id} container={container} busy={busy} act={act} tab={tab} setTab={setTab} stats={stats} statsErr={statsErr} />}
    </DataGate>
  );
}

function ContainerBody({ id, container: detail, busy, act, tab, setTab, stats, statsErr }: {
  id: string; container: ContainerDetail; busy: string;
  act: (action: string) => Promise<void>; tab: Tab; setTab: (t: Tab) => void;
  stats: ContainerStats | null; statsErr: string;
}) {
  const stateColor = detail.state === 'running' ? 'green' : detail.state === 'paused' ? 'amber' : '';
  return (
    <>
      <PageHeader
        eyebrow="container detail"
        title={detail.name}
        meta={
          <>
            <span className="chipset">
              <span className={`tag ${stateColor}`}>{detail.state}</span>
              <HealthBadge detail={detail} />
            </span>
            {' '}<span className="mono">{detail.id}</span> · <span className="mono">{detail.image}</span>
          </>
        }
        actions={
          <>
            <Link href="/containers" aria-label="back to containers" style={{ display: 'inline-flex', color: 'var(--text-3)' }}>
              <ArrowLeftIcon size={16} />
            </Link>
            <ActionRow detail={detail} busy={busy} act={act} />
          </>
        }
      />

      <TabBar tab={tab} setTab={setTab} />

      <Panel title={TAB_LABEL[tab]}>
        <TabBody tab={tab} id={id} detail={detail} stats={stats} statsErr={statsErr} />
      </Panel>
    </>
  );
}
