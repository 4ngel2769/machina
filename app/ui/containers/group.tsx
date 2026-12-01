/** One compose project's worth of containers, as a dense table. */

'use client';

import Link from 'next/link';
import { Fragment } from 'react';
import { Panel } from '@/app/ui/shell';
import { bytes } from '@/app/ui/host/shared';
import type { useContainerActions } from './actions';
import { badge, needsAttention, type Container } from './types';

type Actions = ReturnType<typeof useContainerActions>;

function cpuCell(container: Container): string {
  return container.cpuPct == null ? '—' : `${container.cpuPct.toFixed(1)}%`;
}

function memCell(container: Container): React.ReactNode {
  if (container.memMb == null) return '—';
  const pct = container.memPct == null ? '' : ` · ${container.memPct.toFixed(0)}%`;
  return `${bytes(container.memMb * 1048576)}${pct}`;
}

function portsCell(container: Container): React.ReactNode {
  return container.ports || '—';
}

/** The tag plus a second "starting" chip while docker reports a healthcheck warmup. */
function StateCell({ container }: { container: Container }) {
  const tone = badge(container);
  const color = tone === 'running' ? 'green'
    : tone === 'suspended' || tone === 'queued' ? 'amber'
      : tone === 'provisioning' ? 'violet' : '';
  return (
    <span className="chipset">
      <span
        className={`tag ${color}`}
        style={tone === 'error' ? { color: 'var(--danger)', borderColor: 'var(--danger)' } : undefined}
      >
        {container.health === 'unhealthy' ? 'unhealthy' : container.state}
      </span>
      {container.health === 'starting' && <span className="tag amber">starting</span>}
    </span>
  );
}

/** Stop/start/restart/pause/kill/remove for the row; restart only while running. */
function RowActions({ container, actions }: { container: Container; actions: Actions }) {
  const { busy, act, showLogs, remove, openId } = actions;
  const running = container.state === 'running';
  const paused = container.state === 'paused';
  return (
    <>
      <Link href={`/containers/${encodeURIComponent(container.id)}`} style={{ marginRight: 8 }}>open</Link>
      <button disabled={!!busy} onClick={() => void showLogs(container)}>{openId === container.id ? 'hide' : 'logs'}</button>{' '}
      {running && <button disabled={!!busy} onClick={() => void act(container, 'restart')}>restart</button>}{' '}
      {paused
        ? <button disabled={!!busy} onClick={() => void act(container, 'unpause')}>unpause</button>
        : running && <button disabled={!!busy} onClick={() => void act(container, 'pause')}>pause</button>}{' '}
      {running
        ? <button className="danger" disabled={!!busy} onClick={() => void act(container, 'stop')}>stop</button>
        : <button disabled={!!busy} onClick={() => void act(container, 'start')}>start</button>}{' '}
      {running && (
        <button className="danger" disabled={!!busy} onClick={() => {
          if (confirm(`Kill ${container.name}? SIGKILL — no shutdown hook runs.`)) void act(container, 'kill');
        }}>kill</button>
      )}{' '}
      {container.managed && <button className="danger" disabled={!!busy} onClick={() => void remove(container)}>remove</button>}
    </>
  );
}

function LogsRow({ container, actions }: { container: Container; actions: Actions }) {
  const { openId, logs } = actions;
  if (openId !== container.id) return null;
  return (
    <tr>
      <td colSpan={7}>
        <pre
          className="mono"
          style={{ maxHeight: 280, overflow: 'auto', margin: 0, fontSize: 11, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}
        >{logs[container.id] ?? 'reading logs…'}</pre>
      </td>
    </tr>
  );
}

export function ContainerGroup({ project, containers, actions }: {
  project: string; containers: Container[]; actions: Actions;
}) {
  const running = containers.filter((container) => container.state === 'running').length;
  const broken = containers.filter(needsAttention).length;
  return (
    <Panel title={project} sub={`${running}/${containers.length} up`}>
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead>
              <tr>
                <th>name</th><th>state</th><th>image</th><th>cpu</th><th>ram</th><th>ports</th><th />
              </tr>
            </thead>
            <tbody>
              {containers.map((container) => (
                <Fragment key={container.id}>
                  <tr>
                    <td className="strong"><Link href={`/containers/${encodeURIComponent(container.id)}`}>{container.service ?? container.name}</Link></td>
                    <td><StateCell container={container} /></td>
                    <td className="num muted" style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }} title={container.image}>
                      {container.image}
                    </td>
                    <td className="num">{cpuCell(container)}</td>
                    <td className="num" title={container.memLimitMb ? `of ${bytes(container.memLimitMb * 1048576)}` : undefined}>{memCell(container)}</td>
                    <td className="num muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }} title={container.ports}>
                      {portsCell(container)}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <RowActions container={container} actions={actions} />
                    </td>
                  </tr>
                  <LogsRow container={container} actions={actions} />
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot">
          <span><strong>{containers.length}</strong> containers</span>
          <span><strong>{running}</strong> running</span>
          <span><strong>{broken}</strong> needing attention</span>
        </div>
      </div>
    </Panel>
  );
}
