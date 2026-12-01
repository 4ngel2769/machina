/** Account-side admin cards: quotas editor, users, OS assignment, box assignment. */

'use client';

import { useState } from 'react';
import type { useAdminUsers } from '../use';
import type { Img, Plan, User } from '../types';

import { QuotaEditor } from '@/app/ui/quota';
import { UserAdmin } from '@/app/ui/users';
import { CustomBox } from '@/app/ui/custombox';
import { DataGate } from '@/app/ui/datagate';
import { Skeleton } from '@/app/ui/loaders';
import { Kpi, KpiGrid, Panel } from '@/app/ui/shell';

type UsersState = ReturnType<typeof useAdminUsers>;

export function QuotasCard({ quotas, onSaved }: { quotas: UsersState['quotas']; onSaved: () => void }) {
  const host = quotas?.host;
  return (
    <Panel
      title="Quotas"
      sub="What each account is allowed to provision. Blank means unlimited, 0 means none. Requests over quota are refused at request time, and re-checked when you approve."
    >
      {host && (
        <KpiGrid>
          <Kpi label="running" value={host.committed.running} note="of 20 max" />
          <Kpi
            label="RAM committed"
            value={`${Math.round(host.committed.memoryMb / 1024)} GB`}
            note={host.capacity.memoryMb > 0 ? <>of {Math.round((host.capacity.memoryMb * host.capacity.ramOvercommit) / 1024)} GB ceiling</> : undefined}
          />
          <Kpi label="disk committed" value={`${host.committed.diskGb} GB`} />
        </KpiGrid>
      )}
      <DataGate
        data={quotas} loading={!quotas}
        skeleton={<div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><Skeleton h={34} /><Skeleton h={34} /><Skeleton h={34} /></div>}
      >
        {(loaded) => <QuotaEditor data={loaded} onSaved={onSaved} />}
      </DataGate>
    </Panel>
  );
}

export function UsersCard({ users, quotas, onChanged }: {
  users: User[]; quotas: UsersState['quotas']; onChanged: () => void;
}) {
  return (
    <Panel
      title="Users"
      sub="Registration is closed — accounts exist only because an admin made one. Create, fund, re-role, re-password, suspend and delete here. Allocation (what they may provision) is managed below."
    >
      <UserAdmin users={users} allocations={quotas?.rows ?? []} onChanged={onChanged} />
    </Panel>
  );
}

/** OS assignment per user. */
export function OsAssignCard({ users, imgs, post }: {
  users: User[]; imgs: Img[]; post: UsersState['post'];
}) {
  const [imgPickUser, setImgPickUser] = useState('');
  const [imgPickable, setImgPickable] = useState(true);
  const [imgAssigned, setImgAssigned] = useState('');

  return (
    <Panel title="OS assignment per user">
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <select value={imgPickUser} onChange={(event) => {
          setImgPickUser(event.target.value);
          const user = users.find((candidate) => candidate.id === event.target.value);
          if (user) { setImgPickable(!!user.imagePickable); setImgAssigned(user.assignedImageId ?? ''); }
        }} style={{ maxWidth: 190 }}>
          <option value="">select user…</option>
          {users.filter((user) => user.role === 'user').map((user) => (
            <option key={user.id} value={user.id}>{user.name} {user.imagePickable ? '(pickable)' : '(assigned)'}</option>
          ))}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={imgPickable} onChange={(event) => setImgPickable(event.target.checked)} />
          user can pick OS
        </label>
        <select value={imgAssigned} onChange={(event) => setImgAssigned(event.target.value)} style={{ maxWidth: 220 }}>
          <option value="">no assigned OS</option>
          {imgs.map((image) => <option key={image.id} value={image.id}>{image.name} ({image.status})</option>)}
        </select>
        <button className="primary" disabled={!imgPickUser} onClick={() => {
          void post({ op: 'setUserImage', userId: imgPickUser, imagePickable: imgPickable, assignedImageId: imgAssigned || null }, 'OS assignment');
        }}>save</button>
      </div>
      <div className="panel-sub">When &quot;user can pick OS&quot; is off and an OS is assigned, the user cannot choose — the assigned OS is used automatically.</div>
    </Panel>
  );
}

export function CustomBoxCard({ users, imgs, onCreated }: {
  users: User[]; imgs: Img[]; onCreated: () => void;
}) {
  return (
    <Panel
      title="Custom box (no preset)"
      sub="Pick the cores, memory, disk and transfer allowance yourself. The spec becomes a custom plan row attached to this one box, so it bills and counts toward quota like any other."
    >
      <CustomBox users={users} images={imgs} onCreated={onCreated} />
    </Panel>
  );
}

/** Assign a box to a user directly. */
export function AssignBoxCard({ users, plans, imgs, post }: {
  users: User[]; plans: Plan[]; imgs: Img[]; post: UsersState['post'];
}) {
  const [assignUserId, setAssignUserId] = useState('');
  const [assignName, setAssignName] = useState('');
  const [assignPlanId, setAssignPlanId] = useState('');
  const [assignImageId, setAssignImageId] = useState('');
  return (
    <Panel title="Assign a box to a user">
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <select value={assignUserId} onChange={(event) => setAssignUserId(event.target.value)} style={{ maxWidth: 190 }}>
          <option value="">select user…</option>
          {users.filter((user) => user.role === 'user').map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
        </select>
        <input style={{ width: 160 }} placeholder="instance name" value={assignName} onChange={(event) => setAssignName(event.target.value)} />
        <select value={assignPlanId} onChange={(event) => setAssignPlanId(event.target.value)} style={{ maxWidth: 160 }}>
          <option value="">plan…</option>
          {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
        </select>
        <select value={assignImageId} onChange={(event) => setAssignImageId(event.target.value)} style={{ maxWidth: 220 }}>
          <option value="">OS (optional)…</option>
          {imgs.filter((image) => image.status === 'ready').map((image) => <option key={image.id} value={image.id}>{image.name}</option>)}
        </select>
        <button className="primary" disabled={!assignUserId || !assignName || !assignPlanId} onClick={() => {
          void post({ op: 'createInstance', targetUserId: assignUserId, name: assignName, planId: assignPlanId, imageId: assignImageId || undefined }, 'box assigned');
          setAssignName('');
        }}>create</button>
      </div>
    </Panel>
  );
}
