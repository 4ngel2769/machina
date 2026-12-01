/** The audit log card with its pager. */

'use client';

import { Empty } from '@/app/ui/loaders';
import { Panel } from '@/app/ui/shell';

import type { Aud } from '../types';

export function AuditCard({ aud, auditOffset, setAuditOffset, auditTotal }: {
  aud: Aud[]; auditOffset: number; setAuditOffset: (v: number) => void; auditTotal: number;
}) {
  const label = aud.length ? `${Math.min(auditOffset + 50, auditTotal)} of ${auditTotal}` : String(auditTotal);
  return (
    <Panel title="Audit" value={label} sub="every admin action, newest first">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>when</th><th>actor</th><th>action</th><th>target</th><th>detail</th></tr></thead>
            <tbody>
              {aud.length === 0 && <tr><td colSpan={5}><Empty icon="file-text" text="no audit entries" /></td></tr>}
              {aud.map((entry) => (
                <tr key={entry.id}>
                  <td className="num">{new Date(entry.ts).toLocaleString()}</td>
                  <td>{entry.actorName ?? '—'}</td>
                  <td>{entry.action}</td>
                  <td className="num">{entry.target ?? '—'}</td>
                  <td className="copy">{entry.detail ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot">
          <span><strong>{aud.length}</strong> entries in view</span>
          <span>page <strong>{Math.floor(auditOffset / 50) + 1}</strong> of {Math.max(1, Math.ceil(auditTotal / 50))}</span>
        </div>
      </div>
      <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
        <button disabled={auditOffset === 0} onClick={() => setAuditOffset(Math.max(0, auditOffset - 50))}>newer</button>
        <button disabled={auditOffset + 50 >= auditTotal} onClick={() => setAuditOffset(auditOffset + 50)}>older</button>
      </div>
    </Panel>
  );
}
