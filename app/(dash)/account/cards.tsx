/** The four cards of the account page. */

'use client';

import Link from 'next/link';
import { Skeleton } from '@/app/ui/loaders';
import { Panel } from '@/app/ui/shell';
import type { AccountState } from './use';

export function ProfileCard({ account }: { account: AccountState }) {
  return (
    <Panel
      title="Profile"
      actions={
        <>
          <Link href="/keys" className="primary" style={{ padding: '6px 12px', fontSize: 13, textDecoration: 'none' }}>ssh keys</Link>
          <Link href="/billing" style={{ padding: '6px 12px', fontSize: 13, textDecoration: 'none' }}>billing</Link>
          <button onClick={() => void account.exportData()} style={{ padding: '6px 12px', fontSize: 13 }}>export my data</button>
        </>
      }
    >
      <dl className="kv">
        <dt>name</dt>
        <dd>
          {!account.loaded
            ? <Skeleton w={120} h={15} />
            : <span style={{ fontWeight: 500 }}>{account.name}</span>}
        </dd>
        <dt>role</dt>
        <dd>{!account.loaded ? <Skeleton w={160} h={11} /> : account.role}</dd>
        <dt>balance</dt>
        <dd className="mono">{!account.loaded ? <Skeleton w={80} h={11} /> : `$${(account.balance ?? 0) / 100}`}</dd>
      </dl>
    </Panel>
  );
}

export function PasswordCard({ account }: { account: AccountState }) {
  return (
    <Panel title="Change password">
      <form onSubmit={(event) => void account.changePw(event)}>
        <div className="row">
          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="cp">current password</label>
            <input id="cp" type="password" value={account.currentPw} onChange={(event) => account.setCurrentPw(event.target.value)} autoComplete="current-password" />
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="np">new password (8-72)</label>
            <input id="np" type="password" value={account.newPw} onChange={(event) => account.setNewPw(event.target.value)} autoComplete="new-password" />
          </div>
          <button type="submit" disabled={account.pwBusy || !account.currentPw || account.newPw.length < 8}>update</button>
        </div>
      </form>
    </Panel>
  );
}

export function RequestsCard({ account }: { account: AccountState }) {
  return (
    <Panel title="Instance requests">
      {!account.loaded && <Skeleton h={60} />}
      {account.loaded && account.reqs.length === 0 && <div className="muted">none</div>}
      {account.reqs.length > 0 && (
        <div className="tablewrap">
          <div className="dtable-wrap">
            <table className="dtable">
              <thead><tr><th>instance</th><th>plan</th><th>status</th><th>review note</th></tr></thead>
              <tbody>
                {account.reqs.map((request) => (
                  <tr key={request.id}>
                    <td className="strong num">{request.name}</td>
                    <td className="num">{request.planId}</td>
                    <td><span className="tag">{request.status}</span></td>
                    <td>{request.reviewNote
                      ? <span className="muted" style={{ fontSize: 11 }}>{request.reviewNote}</span>
                      : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="dtable-foot"><span><strong>{account.reqs.length}</strong> requests</span></div>
        </div>
      )}
    </Panel>
  );
}

export function DeletionCard({ account }: { account: AccountState }) {
  const pendingDel = account.delReqs.find((delReq) => delReq.status === 'pending');
  return (
    <Panel
      title="Data deletion (GDPR)"
      sub="request permanent deletion of your account and all associated data. requires admin approval."
    >
      {pendingDel ? (
        <div className="muted">a deletion request is pending (submitted {new Date(pendingDel.requestedAt).toLocaleString()})</div>
      ) : (
        <button onClick={() => void account.requestDeletion()} disabled={account.delBusy} style={{ color: 'var(--danger, #f87171)' }}>
          {account.delBusy ? 'submitting…' : 'request account deletion'}
        </button>
      )}
    </Panel>
  );
}
