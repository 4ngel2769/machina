/** The four cards of the billing page. */

'use client';

import { relTime } from '@/app/ui/time';
import { DataGate } from '@/app/ui/datagate';
import { Skeleton } from '@/app/ui/loaders';
import { Kpi, KpiGrid, Panel } from '@/app/ui/shell';
import type { BillingState } from './use';

export function BalanceCard({ billing }: { billing: BillingState }) {
  const low = billing.balance !== null && billing.balance < 100;
  return (
    <KpiGrid>
      <Kpi
        label="balance"
        value={!billing.loaded
          ? <Skeleton w={110} h={30} r={6} />
          : billing.balance === null ? '—' : `$${(billing.balance / 100).toFixed(2)}`}
        note={low
          ? <span className="tag amber" title="auto-suspends when it hits zero">low balance</span>
          : billing.balance !== null ? <span>ready</span> : null}
      />
      {billing.accruedCents > 0 && (
        <Kpi
          label="accrued this cycle"
          value={`$${(billing.accruedCents / 100).toFixed(2)}`}
          note={`${billing.accruedHours}h unsettled`}
        />
      )}
      <Kpi
        label="host capacity"
        value={billing.cap
          ? <>{billing.cap.running}<span className="muted" style={{ fontSize: 13 }}> / {billing.cap.max}</span></>
          : '…'}
        note="running VMs"
      />
    </KpiGrid>
  );
}

export function ForecastCard({ billing }: { billing: BillingState }) {
  const burn = billing.running.reduce((totalCents, instance) => totalCents + (instance.rateHourlyCents ?? 0), 0);
  const bal = billing.balance ?? 0;
  const days = burn > 0 ? Math.floor(bal / burn / 24) : null;
  const lasts = billing.running.length === 0 ? '—' : days !== null ? (days > 365 ? '>1y' : `${days}d`) : '<1d';
  return (
    <Panel
      title="Spend forecast"
      value={`$${(burn / 100).toFixed(2)}/h`}
      sub="hourly burn across your running VMs"
    >
      <div style={{ display: 'flex', gap: 26, flexWrap: 'wrap' }}>
        <div>
          <div className="kpi-label">monthly at this rate</div>
          <div className="mono" style={{ fontSize: 20, marginTop: 4 }}>${((burn * 24 * 30) / 100).toFixed(2)}</div>
        </div>
        <div>
          <div className="kpi-label">balance lasts</div>
          <div className="mono" style={{ fontSize: 20, marginTop: 4, color: days !== null && days < 3 ? 'var(--warn)' : undefined }}>
            {lasts}
          </div>
        </div>
      </div>
      <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
        based on your {billing.running.length} running VM{billing.running.length === 1 ? '' : 's'} right now. VMs suspend automatically at zero.
      </div>
    </Panel>
  );
}

export function PasswordCard({ billing }: { billing: BillingState }) {
  return (
    <Panel
      title="Change password"
      sub="persists across restarts; the seed never rewrites it unless ADMIN_FORCE_RESET=1"
    >
      <form onSubmit={(event) => void billing.changePw(event)}>
        <div className="row">
          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="cp">current password</label>
            <input id="cp" type="password" value={billing.currentPw} onChange={(event) => billing.setCurrentPw(event.target.value)} autoComplete="current-password" />
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="np">new password (8-72)</label>
            <input id="np" type="password" value={billing.newPw} onChange={(event) => billing.setNewPw(event.target.value)} autoComplete="new-password" />
          </div>
          <button type="submit" disabled={billing.pwBusy || !billing.currentPw || billing.newPw.length < 8}>update</button>
        </div>
      </form>
    </Panel>
  );
}

export function LedgerCard({ billing }: { billing: BillingState }) {
  return (
    <Panel title="Ledger" sub="credit movements, newest first">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>when</th><th>reason</th><th>delta</th><th>note</th></tr></thead>
            <tbody>
              <DataGate
                data={billing.loaded ? billing.ledger : null} loading={!billing.loaded}
                isEmpty={(rows) => rows.length === 0}
                emptyIcon="file-text" emptyText="no movements yet"
                skeleton={(
                  <>
                    {Array.from({ length: 4 }).map((_, n) => (
                      <tr key={n}>{Array.from({ length: 4 }).map((__, cell) => (
                        <td key={cell}><Skeleton w={cell === 3 ? '50%' : '75%'} h={10} /></td>
                      ))}</tr>
                    ))}
                  </>
                )}
              >
                {(rows) => rows.map((entry) => (
                <tr key={entry.id}>
                  <td title={new Date(entry.createdAt).toLocaleString()}>{relTime(entry.createdAt)}</td>
                  <td><span className="tag">{entry.reason}</span></td>
                  <td className="num" style={{ color: entry.deltaCents >= 0 ? 'var(--ok)' : 'var(--danger)' }}>
                    {entry.deltaCents >= 0 ? '+' : ''}{(entry.deltaCents / 100).toFixed(2)}
                  </td>
                  <td className="copy">{entry.note ?? '—'}</td>
                </tr>
                ))}
              </DataGate>
            </tbody>
          </table>
        </div>
        {billing.loaded && (
          <div className="dtable-foot">
            <span><strong>{billing.ledger.length}</strong> movements shown</span>
          </div>
        )}
      </div>
      {billing.nextCursor && (
        <div style={{ marginTop: 10 }}>
          <button disabled={billing.ledgerBusy} onClick={() => void billing.loadOlder()}>
            {billing.ledgerBusy ? 'loading…' : 'older entries'}
          </button>
        </div>
      )}
    </Panel>
  );
}
