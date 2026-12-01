/** Disk list and attach for one host VM. */

'use client';

import { Panel } from '@/app/ui/shell';
import { Field } from '../shared';
import { fieldValue } from './form';
import type { Detail, Op } from './types';

function sizeCell(sizeGb: number | null): React.ReactNode {
  if (!sizeGb) return '—';
  return `${sizeGb} GB`;
}

function DiskRow({ disk, busy, op }: {
  disk: Detail['disks'][number]; busy: string; op: Op;
}) {
  const detach = () => {
    if (confirm(`detach ${disk.target}? the file stays on the host.`)) {
      void op({ op: 'diskDetach', target: disk.target }, 'detach disk');
    }
  };
  return (
    <tr>
      <td className="num strong">{disk.target}</td><td>{disk.bus}</td><td>{disk.device}</td><td>{disk.format}</td>
      <td className="num">{sizeCell(disk.sizeGb)}</td>
      <td className="num muted" style={{ maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis' }}>{disk.source || '—'}</td>
      <td style={{ textAlign: 'right' }}>
        {disk.device === 'disk' && (
          <button style={{ color: 'var(--danger, #f87171)' }} disabled={!!busy} onClick={detach}>detach</button>
        )}
      </td>
    </tr>
  );
}

export function DisksCard({ vm, busy, op }: { vm: Detail; busy: string; op: Op }) {
  const attach = () => {
    void op({ op: 'diskAttach', sizeGb: Number(fieldValue('disk-gb')) }, 'attach disk');
  };
  return (
    <Panel title="disks">
      <div className="tablewrap">
        <div className="dtable-wrap">
          <table className="dtable">
            <thead><tr><th>target</th><th>bus</th><th>device</th><th>format</th><th>size</th><th>source</th><th /></tr></thead>
            <tbody>
              {vm.disks.map((disk) => <DiskRow key={disk.target + disk.source} disk={disk} busy={busy} op={op} />)}
            </tbody>
          </table>
        </div>
        <div className="dtable-foot"><span><strong>{vm.disks.length}</strong> disks attached</span></div>
      </div>
      <div className="toolbar">
        <Field label="new disk (GB)"><input id="disk-gb" style={{ width: 90 }} defaultValue="20" className="mono" /></Field>
        <button disabled={!!busy} onClick={attach}>attach a new disk</button>
      </div>
    </Panel>
  );
}
