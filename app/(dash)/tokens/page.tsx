/**
 * API tokens page: mint a named token with an explicit scope set (Immich-style
 * granularity), see last-used/expiry, revoke. The secret is shown exactly
 * once in a copy box after minting.
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/app/ui/toast';
import { DataGate } from '@/app/ui/datagate';
import { Empty, Skeleton, useMinVisible } from '@/app/ui/loaders';
import { PageHeader, Panel } from '@/app/ui/shell';

type Token = {
  id: string; name: string; prefix: string; scopes: string;
  last_used_at: number | null; expires_at: number | null;
  revoked_at: number | null; created_at: number;
};
type ScopeList = { ok: boolean; scopes: string[]; tokens: Token[] };

const SCOPE_LABEL: Record<string, string> = {
  'instances:read': 'view instances',
  'instances:write': 'start/stop/delete instances',
  'requests:read': 'view requests',
  'requests:write': 'create/cancel requests',
  'keys:read': 'view ssh keys',
  'keys:write': 'manage ssh keys',
  'quota:read': 'view quota',
  'billing:read': 'view billing',
  'account:read': 'view account',
  'notifications:read': 'view notifications',
  'notifications:write': 'manage notifications',
  'admin:*': 'admin (all surfaces)',
};

function fmt(ts: number | null): string {
  return ts ? new Date(ts).toLocaleDateString() : '—';
}

function isDead(token: Token, now: number): boolean {
  return token.revoked_at !== null || (token.expires_at !== null && token.expires_at <= now);
}

/** The one-time secret reveal card. */
function MintedCard({ secret, onDone }: { secret: string; onDone: () => void }) {
  const toast = useToast();
  return (
    <Panel title="Token created — copy it now">
      <code className="mono" style={{ display: 'block', wordBreak: 'break-all', fontSize: 12, background: 'var(--surface-2)', padding: '8px 10px', borderRadius: 6 }}>{secret}</code>
      <div className="chipset" style={{ marginTop: 8 }}>
        <button className="primary" onClick={() => { void navigator.clipboard.writeText(secret); toast.ok('copied'); }}>copy</button>
        <button onClick={onDone}>done</button>
      </div>
    </Panel>
  );
}

/** The mint form: name, scope checkboxes, optional expiry. */
function MintForm({ scopes, busy, onMint }: {
  scopes: string[]; busy: boolean;
  onMint: (name: string, picked: string[], days: string) => void;
}) {
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [days, setDays] = useState('');

  const toggle = (scope: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(scope)) next.delete(scope); else next.add(scope);
      return next;
    });
  };

  return (
    <Panel title="New token">
      <div style={{ display: 'grid', gap: 12 }}>
        <div>
          <label htmlFor="tok-name">name</label>
          <input id="tok-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. backup script" maxLength={64} />
        </div>
        <div>
          <label>permissions</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '6px 14px' }}>
            {scopes.map((scope) => (
              <label key={scope} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--text)', cursor: 'pointer' }}>
                <input type="checkbox" checked={picked.has(scope)} onChange={() => toggle(scope)} />
                {SCOPE_LABEL[scope] ?? scope}
                <span className="muted" style={{ fontSize: 11 }}>({scope})</span>
              </label>
            ))}
          </div>
        </div>
        <div style={{ maxWidth: 200 }}>
          <label htmlFor="tok-days">expires in days (blank = never)</label>
          <input id="tok-days" type="number" min={1} max={365} value={days} onChange={(e) => setDays(e.target.value)} placeholder="—" />
        </div>
        <div>
          <button className="primary" disabled={busy || !picked.size} onClick={() => onMint(name, [...picked], days)}>
            {busy ? 'minting…' : 'create token'}
          </button>
        </div>
      </div>
    </Panel>
  );
}

function TokenRow({ token, onRevoke }: { token: Token; onRevoke: (id: string) => void }) {
  // Captured once per mount; expiry is day-granularity so staleness is harmless.
  const [now] = useState(() => Date.now());
  const dead = isDead(token, now);
  let scopeList: string[] = [];
  try { scopeList = JSON.parse(token.scopes) as string[]; } catch { scopeList = []; }
  return (
    <tr style={{ opacity: dead ? 0.55 : 1 }}>
      <td className="strong">{token.name} <code className="muted num" style={{ fontSize: 11 }}>{token.prefix}…</code></td>
      <td>
        <span className="chipset">
          {scopeList.map((scope) => <span className="tag" key={scope}>{scope}</span>)}
        </span>
      </td>
      <td className="num">{fmt(token.created_at)}</td>
      <td className="num">{fmt(token.last_used_at)}</td>
      <td className="num">{fmt(token.expires_at)}</td>
      <td>
        <span className={`tag ${dead ? 'amber' : 'green'}`}>
          {dead ? (token.revoked_at ? 'revoked' : 'expired') : 'active'}
        </span>
      </td>
      <td>{!dead && <button className="danger" onClick={() => onRevoke(token.id)}>revoke</button>}</td>
    </tr>
  );
}

export default function TokensPage() {
  const toast = useToast();
  const [data, setData] = useState<ScopeList | null>(null);
  const [minted, setMinted] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ready = useMinVisible(400);

  const load = useCallback(async () => {
    const response = await fetch('/api/tokens', { cache: 'no-store' });
    if (response.ok) setData(await response.json());
    else toast.err('could not load tokens');
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  const mint = async (name: string, picked: string[], days: string) => {
    setBusy(true);
    const response = await fetch('/api/tokens', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: name.trim() || 'token',
        scopes: picked,
        expiresInDays: days ? Number(days) : undefined,
      }),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (response.ok && body.token?.secret) {
      setMinted(body.token.secret);
      void load();
    } else toast.err(body.error ?? 'mint failed');
  };

  const revoke = async (id: string) => {
    if (!confirm('revoke this token? Anything using it stops working immediately.')) return;
    const response = await fetch('/api/tokens', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }),
    });
    if (response.ok) { toast.ok('token revoked'); void load(); }
    else toast.err('revoke failed');
  };

  const scopes = data?.scopes ?? [];
  const tokens = data?.tokens ?? [];

  return (
    <>
      <PageHeader
        eyebrow="workspace / access"
        title="API tokens"
        meta="programmatic access to the machina api · the secret is shown once, only its hash is stored"
      />

      {minted && <MintedCard secret={minted} onDone={() => setMinted(null)} />}
      <MintForm scopes={scopes} busy={busy} onMint={(n, p, d) => void mint(n, p, d)} />

      <DataGate
        data={data} loading={!ready || data === null}
        isEmpty={(payload) => payload.tokens.length === 0}
        emptyIcon="key" emptyText="no tokens yet"
        skeleton={<Skeleton h={120} />}
      >
        {(payload) => <TokenList tokens={payload.tokens} onRevoke={(id) => void revoke(id)} />}
      </DataGate>
    </>
  );
}

function TokenList({ tokens, onRevoke }: { tokens: Token[]; onRevoke: (id: string) => void }) {
  if (tokens.length === 0) return <Empty icon="key" text="no tokens yet" />;
  return (
    <Panel title="API tokens" sub="active credentials and their scope grants">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>name</th><th>scopes</th><th>created</th><th>last used</th><th>expires</th><th>status</th><th /></tr></thead>
            <tbody>
              {tokens.map((token) => <TokenRow key={token.id} token={token} onRevoke={onRevoke} />)}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot"><span><strong>{tokens.length}</strong> tokens</span></div>
      </div>
    </Panel>
  );
}
