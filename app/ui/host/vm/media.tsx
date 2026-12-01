/** CD-ROM media and the ISO library for one host VM. */

'use client';

import { Ring, Empty } from '@/app/ui/loaders';
import { Panel } from '@/app/ui/shell';
import { Field } from '../shared';
import { fieldValue, pickedFile } from './form';
import type { Detail, IsoList, Op } from './types';

/** Last path segment of the backing file, or a placeholder for an empty drive. */
function mediaName(source: string): string {
  return source ? source.split('/').pop() ?? source : '(empty)';
}

function MediaRow({ disk, busy, op }: {
  disk: Detail['disks'][number]; busy: string; op: Op;
}) {
  const eject = () => {
    if (confirm(`eject ${disk.target}?`)) void op({ op: 'isoDetach', target: disk.target }, 'eject media');
  };
  return (
    <tr>
      <td className="num strong">{disk.target}</td><td>{disk.bus}</td>
      <td className="num muted" style={{ maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis' }}>{mediaName(disk.source)}</td>
      <td style={{ textAlign: 'right' }}>
        <button disabled={!!busy} onClick={eject}>eject</button>
      </td>
    </tr>
  );
}

/** Why the insert button is unavailable, or blank when it is available. */
function insertHint(running: boolean, isos: IsoList['isos']): string {
  if (running) return 'stop the VM to change media';
  return isos.length ? '' : 'no isos uploaded yet';
}

function SpiceRow({ vm, running, busy, op }: { vm: Detail; running: boolean; busy: string; op: Op }) {
  const state = vm.spice ? `enabled on 127.0.0.1:${vm.spice.port}` : 'off';
  const hint = running ? 'stop the VM to change the console' : vm.spice ? `remote-viewer spice://127.0.0.1:${vm.spice.port}` : '';
  return (
    <div className="toolbar" style={{ marginTop: 10, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
      <Field label="spice console"><span className="muted">{state}</span></Field>
      <button disabled={!!busy || running} onClick={() => void op({ op: 'spice', on: !vm.spice }, vm.spice ? 'disable spice' : 'enable spice')}>
        {vm.spice ? 'disable' : 'enable'}
      </button>
      <span className="muted">{hint}</span>
    </div>
  );
}

export function MediaCard({ vm, running, busy, op, isos, maxGb, uploadBusy, onUpload }: {
  vm: Detail; running: boolean; busy: string; op: Op; isos: IsoList['isos']; maxGb: number;
  uploadBusy: boolean; onUpload: (file: File | null) => void;
}) {
  const drives = vm.disks.filter((disk) => disk.device === 'cdrom');
  const insert = () => {
    const iso = fieldValue('iso-pick');
    if (iso) void op({ op: 'isoAttach', iso }, 'insert media');
  };
  const upload = () => onUpload(pickedFile('iso-file'));
  return (
    <Panel title="media">
      {drives.length === 0 ? <Empty icon="disc" text="no cdrom attached" /> : (
        <div className="tablewrap">
          <div className="dtable-wrap">
            <table className="dtable">
              <thead><tr><th>target</th><th>bus</th><th>media</th><th /></tr></thead>
              <tbody>{drives.map((disk) => <MediaRow key={disk.target + disk.source} disk={disk} busy={busy} op={op} />)}</tbody>
            </table>
          </div>
          <div className="dtable-foot"><span><strong>{drives.length}</strong> cdrom drives</span></div>
        </div>
      )}

      <div className="toolbar">
        <Field label="insert iso">
          <select id="iso-pick" defaultValue="" style={{ minWidth: 220 }}>
            <option value="">select…</option>
            {isos.map((iso) => <option key={iso.name} value={iso.name}>{iso.name} · {iso.sizeMb} MB</option>)}
          </select>
        </Field>
        <button disabled={!!busy || running || !isos.length} onClick={insert}>insert</button>
        <span className="muted">{insertHint(running, isos)}</span>
      </div>

      <div className="toolbar" style={{ marginTop: 10, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
        <Field label={`upload iso (max ${maxGb} GB)`}>
          <input id="iso-file" type="file" accept=".iso,application/x-iso9660-image" />
        </Field>
        <button disabled={!!busy || uploadBusy} onClick={upload}>{uploadBusy ? <Ring size={11} /> : 'upload'}</button>
      </div>

      <SpiceRow vm={vm} running={running} busy={busy} op={op} />
    </Panel>
  );
}
