/** Machines tab of the host console: every domain libvirt knows about. */

'use client';

import Link from 'next/link';
import { Ring, Empty } from '@/app/ui/loaders';
import { Panel } from '@/app/ui/shell';
import { bytes } from '../shared';
import type { InstRow, Vm, VmPost } from './types';

/** Label for the button that flips a domain's power state. */
function powerLabel(running: boolean): string {
  return running ? 'shutdown' : 'start';
}

function ownerCell(vm: Vm): React.ReactNode {
  if (vm.system) return <span className="muted">system</span>;
  return vm.owner?.name;
}

/** "2 / 4" when the domain can be hot-plugged above its running count. */
function cpuCell(vm: Vm): string {
  const above = vm.vcpuMax && vm.vcpuMax !== vm.vcpu ? ` / ${vm.vcpuMax}` : '';
  return vm.vcpu ? `${vm.vcpu}${above}` : '—';
}

function memCell(vm: Vm): string {
  return vm.memMb ? `${Math.round(vm.memMb / 1024)} GB` : '—';
}

function stateTag(state: string): React.ReactNode {
  const color = state === 'running' ? 'green' : state === 'paused' ? 'amber' : '';
  return <span className={`tag ${color}`}>{state}</span>;
}

function VmRow({ vm, busy, vmPost }: { vm: Vm; busy: string; vmPost: VmPost }) {
  const running = vm.state === 'running';
  const action = powerLabel(running);
  const label = `${vm.name} ${action}`;
  return (
    <tr key={vm.name}>
      <td className="num strong"><Link href={`/host/${encodeURIComponent(vm.name)}`}>{vm.name}</Link></td>
      <td>{stateTag(vm.state)}</td>
      <td>{ownerCell(vm)}</td>
      <td className="num">{cpuCell(vm)}</td>
      <td className="num">{memCell(vm)}</td>
      <td><span className="chipset">{vm.persistent ? <span className="tag">defined</span> : <span className="tag amber">transient</span>}</span></td>
      <td>{vm.autostart ? 'yes' : <span className="muted">no</span>}</td>
      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
        <button disabled={!!busy} onClick={() => vmPost(vm.name, { op: 'power', action }, label)}>
          {busy === label ? <Ring size={10} /> : running ? 'stop' : 'start'}
        </button>
        <Link href={`/host/${encodeURIComponent(vm.name)}`} style={{ marginLeft: 8 }}>open</Link>
      </td>
    </tr>
  );
}

function OwnerSelect({ owner, setOwner, users, instances }: {
  owner: string;
  setOwner: (value: string) => void;
  users: InstRow[] | { id: string; name: string }[];
  instances: InstRow[];
}) {
  const owners = (users as { id: string; name: string }[]).filter((user) => instances.some((instance) => instance.uid === user.id));
  return (
    <select value={owner} onChange={(event) => setOwner(event.target.value)} style={{ maxWidth: 240 }}>
      <option value="visible">system + admin-owned</option>
      <option value="all">everything</option>
      {owners.map((user) => <option key={user.id} value={user.id}>owner: {user.name}</option>)}
    </select>
  );
}

export function Machines({ vms, users, instances, owner, setOwner, busy, vmPost }: {
  vms: Vm[];
  users: { id: string; name: string }[];
  instances: InstRow[];
  owner: string;
  setOwner: (value: string) => void;
  busy: string;
  vmPost: VmPost;
}) {
  const running = vms.filter((vm) => vm.state === 'running').length;
  return (
    <Panel title={`${vms.length} machine${vms.length === 1 ? '' : 's'}`} actions={<OwnerSelect owner={owner} setOwner={setOwner} users={users} instances={instances} />}>
      {vms.length === 0 ? <Empty icon="server" text="no machines in this view" /> : (
        <div className="tablewrap">
          <div className="dtable-wrap">
            <table className="dtable">
              <thead><tr>
                <th>name</th><th>state</th><th>owner</th><th>vCPU</th><th>RAM</th><th>boot</th><th>autostart</th><th />
              </tr></thead>
              <tbody>
                {vms.map((vm) => <VmRow key={vm.name} vm={vm} busy={busy} vmPost={vmPost} />)}
              </tbody>
            </table>
          </div>
          <div className="dtable-foot">
            <span><strong>{vms.length}</strong> in view</span>
            <span><strong>{running}</strong> running</span>
          </div>
        </div>
      )}
    </Panel>
  );
}

/** Total RAM in use, for the page subtitle. */
export function memSummary(host: { memTotalMb: number; memFreeMb: number }): string {
  const used = bytes((host.memTotalMb - host.memFreeMb) * 1048576);
  return `${used} of ${bytes(host.memTotalMb * 1048576)} RAM used`;
}
