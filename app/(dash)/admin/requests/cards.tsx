/** Request queues: instance requests and account-deletion requests. */

'use client';

import type { DelReq, InstReq } from '../types';

import { useToast } from '@/app/ui/toast';
import { Empty } from '@/app/ui/loaders';
import { Panel } from '@/app/ui/shell';

async function decide(url: string, operation: string, okMsg: string, toast: ReturnType<typeof useToast>, reload: () => Promise<void>) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: operation }) });
  const body = await res.json().catch(() => ({}));
  if (res.ok) toast.ok(okMsg); else toast.err(body.error ?? 'fail');
  void reload();
}

/** State reads as a coloured tag; unknown states stay neutral info. */
function statusTag(status: string) {
  const tone = status === 'pending' ? 'amber'
    : /approved|fulfilled|complete|done/i.test(status) ? 'green'
      : /reject|denied|failed|error/i.test(status) ? 'red'
        : 'blue';
  return <span className={`tag ${tone}`}>{status}</span>;
}

export function RequestsCard({ reqs, reload }: { reqs: InstReq[]; reload: () => Promise<void> }) {
  const toast = useToast();
  const pending = reqs.filter((request) => request.status === 'pending').length;
  return (
    <Panel title="Instance requests" value={pending} sub="pending review">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>user</th><th>name</th><th>plan</th><th>status</th><th>note</th><th /></tr></thead>
            <tbody>
              {reqs.length === 0 && <tr><td colSpan={6}><Empty icon="inbox" text="no instance requests" /></td></tr>}
              {reqs.map((request) => (
                <ReqRow key={request.id} request={request} toast={toast} reload={reload} />
              ))}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot">
          <span><strong>{reqs.length}</strong> requests</span>
          <span><strong>{pending}</strong> pending</span>
        </div>
      </div>
    </Panel>
  );
}

function ReqRow({ request, toast, reload }: { request: InstReq; toast: ReturnType<typeof useToast>; reload: () => Promise<void> }) {
  return (
    <tr>
      <td className="num">{request.userId.slice(0, 8)}</td>
      <td className="strong">{request.name}</td>
      <td><span className="tag violet">{request.planId}</span></td>
      <td>{statusTag(request.status)}</td>
      <td className="muted" style={{ fontSize: 11 }}>{request.note ?? '—'}</td>
      <td>
        <div className="snapacts">
          {request.status === 'pending' && (
            <>
              <button onClick={async () => {
                const res = await fetch(`/api/requests/${request.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'approve' }) });
                const body = await res.json().catch(() => ({}));
                if (res.ok) toast.ok(`approved (${body.instanceId ?? ''})`); else toast.err(body.error ?? 'fail');
                void reload();
              }}>approve</button>
              <button onClick={() => void decide(`/api/requests/${request.id}`, 'reject', 'rejected', toast, reload)}>reject</button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

export function DeletionsCard({ delReqs, reload }: { delReqs: DelReq[]; reload: () => Promise<void> }) {
  const toast = useToast();
  const pending = delReqs.filter((delReq) => delReq.status === 'pending').length;
  return (
    <Panel title="Deletion requests" value={pending} sub="pending review">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>user</th><th>status</th><th>requested</th><th /></tr></thead>
            <tbody>
              {delReqs.length === 0 && <tr><td colSpan={4}><Empty icon="inbox" text="no deletion requests" /></td></tr>}
              {delReqs.map((delReq) => (
                <DelRow key={delReq.id} delReq={delReq} toast={toast} reload={reload} />
              ))}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot">
          <span><strong>{delReqs.length}</strong> requests</span>
          <span><strong>{pending}</strong> pending</span>
        </div>
      </div>
    </Panel>
  );
}

function DelRow({ delReq, toast, reload }: { delReq: DelReq; toast: ReturnType<typeof useToast>; reload: () => Promise<void> }) {
  return (
    <tr>
      <td className="num">{delReq.userId.slice(0, 12)}</td>
      <td>{statusTag(delReq.status)}</td>
      <td className="num">{new Date(delReq.requestedAt).toLocaleString()}</td>
      <td>
        <div className="snapacts">
          {delReq.status === 'pending' && (
            <>
              <button onClick={async () => {
                const res = await fetch(`/api/deletion/${delReq.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'fulfill' }) });
                const body = await res.json().catch(() => ({}));
                if (res.ok) toast.ok(`fulfilled (${body.destroyed ?? 0} VMs)`); else toast.err(body.error ?? 'fail');
                void reload();
              }} style={{ color: 'var(--danger, #f87171)' }}>fulfill (delete)</button>
              <button onClick={() => void decide(`/api/deletion/${delReq.id}`, 'reject', 'rejected', toast, reload)}>reject</button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}
