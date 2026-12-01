/**
 * In-app notification feed: warnings, errors, confirmations. Unread items
 * sort first by recency; each links to the instance/request it concerns.
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/app/ui/toast';
import { DataGate } from '@/app/ui/datagate';
import { useMinVisible } from '@/app/ui/loaders';
import { PageHeader, Panel, TabStrip } from '@/app/ui/shell';
import { InfoIcon, CheckIcon, WarnIcon, XIcon } from '@/app/ui/icons';
import type { ReactNode } from 'react';

type Notification = {
  id: string; kind: 'info' | 'ok' | 'warn' | 'error';
  title: string; body: string; link: string | null;
  readAt: number | null; createdAt: number;
};

const KIND_ICON: Record<Notification['kind'], ReactNode> = {
  info: <InfoIcon size={14} />,
  ok: <CheckIcon size={14} />,
  warn: <WarnIcon size={14} />,
  error: <XIcon size={14} />,
};
const KIND_COLOR: Record<Notification['kind'], string> = {
  info: 'var(--accent)', ok: 'var(--ok)', warn: 'var(--warn)', error: 'var(--danger)',
};
const KIND_TAG: Record<Notification['kind'], 'blue' | 'green' | 'amber' | ''> = {
  info: 'blue', ok: 'green', warn: 'amber', error: '',
};

function ago(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return `${Math.floor(diff / 86_400_000)}d ago`;
}

export default function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState<Notification[] | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const ready = useMinVisible(400);

  const load = useCallback(async () => {
    const response = await fetch('/api/notifications', { cache: 'no-store' });
    if (response.ok) {
      const body = await response.json();
      setItems(body.items);
    } else toast.err('could not load notifications');
  }, [toast]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 15_000);
    return () => clearInterval(timer);
  }, [load]);

  const act = async (op: string, id?: string) => {
    const response = await fetch('/api/notifications', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op, id }),
    });
    if (!response.ok) { toast.err('action failed'); return; }
    void load();
  };

  const shown = (items ?? []).filter((item) => filter === 'all' || item.readAt === null);
  const unread = items ? items.filter((item) => item.readAt === null).length : null;

  return (
    <>
      <PageHeader
        eyebrow="workspace / activity"
        title="Notifications"
        meta={unread === null ? 'loading…' : `${unread} unread`}
        actions={<button onClick={() => void act('read-all')}>mark all read</button>}
      />
      <TabStrip
        tabs={[
          { key: 'all' as const, label: 'all', count: items?.length },
          { key: 'unread' as const, label: 'unread', count: unread ?? undefined },
        ]}
        value={filter}
        onChange={setFilter}
      />
      <NotificationBody ready={ready} items={items} shown={shown} filter={filter} act={act} />
    </>
  );
}

function NotificationBody({ ready, items, shown, filter, act }: {
  ready: boolean;
  items: Notification[] | null;
  shown: Notification[];
  filter: 'all' | 'unread';
  act: (op: string, id?: string) => Promise<void>;
}) {
  return (
    <DataGate
      data={items} loading={!ready || items === null}
      isEmpty={(rows) => shown.length === 0}
      emptyIcon="bell"
      emptyText={filter === 'unread' ? 'nothing unread — all caught up' : 'no notifications yet'}
    >
      {() => <NotificationList items={shown} act={act} />}
    </DataGate>
  );
}

function NotificationList({ items, act }: { items: Notification[]; act: (op: string, id?: string) => Promise<void> }) {
  return (
    <Panel title="Activity" sub="warnings, errors and confirmations">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th style={{ width: 24 }} /><th>kind</th><th>notification</th><th>detail</th><th>when</th></tr></thead>
            <tbody>
              {items.map((item) => {
                const unread = item.readAt === null;
                return (
                  <tr key={item.id} style={{ opacity: unread ? 1 : 0.65 }}>
                    <td>{unread && <span className="jobdot run" aria-label="unread" />}</td>
                    <td><span className={`tag ${KIND_TAG[item.kind]}`} style={item.kind === 'error' ? { color: 'var(--danger)' } : undefined}>{item.kind}</span></td>
                    <td className="strong">
                      <span className="chipset">
                        <span aria-hidden style={{ color: KIND_COLOR[item.kind], width: 16, display: 'inline-flex' }}>
                          {KIND_ICON[item.kind]}
                        </span>
                        {item.link
                          ? <Link href={item.link} onClick={() => { if (unread) void act('read', item.id); }}>{item.title}</Link>
                          : item.title}
                      </span>
                    </td>
                    <td className="muted">{item.body}</td>
                    <td className="num" title={new Date(item.createdAt).toLocaleString()}>{ago(item.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot"><span><strong>{items.length}</strong> shown</span></div>
      </div>
    </Panel>
  );
}
