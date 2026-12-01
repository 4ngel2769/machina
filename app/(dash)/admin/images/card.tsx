/** Image library card: list, sync, import. */

'use client';

import { useEffect, useState } from 'react';
import type { Img } from '../types';

import { ThinkingOrb } from 'thinking-orbs';
import { Empty } from '@/app/ui/loaders';
import { BorderBeam } from 'border-beam';
import { Panel } from '@/app/ui/shell';

type Post = (body: object, label?: string) => Promise<void>;

/** Image state: live work stays amber, settled work green, failure red. */
function statusTag(status: string) {
  const tone = /ready|done|active/i.test(status) ? 'green'
    : /downloading|queued|syncing|provisioning/i.test(status) ? 'amber'
      : /error|failed/i.test(status) ? 'red'
        : 'blue';
  return <span className={`tag ${tone}`}>{status}</span>;
}

function ImageRow({ image, post }: { image: Img; post: Post }) {
  return (
    <tr>
      <td className="strong">{image.name}</td>
      <td>
        <span className="chipset">
          {image.status === 'downloading' ? (
            <ThinkingOrb state="working" size={20} theme="dark" aria-label="downloading" />
          ) : null}
          {statusTag(image.status)}
        </span>
        {image.failure ? <div className="copy">{image.failure}</div> : null}
      </td>
      <td className="num">{(image.sizeBytes / 1024 / 1024).toFixed(0)}MB</td>
      <td className="num">{image.sha256 ? `${image.sha256.slice(0, 12)}…` : '—'}</td>
      <td className="num">{image.updatedAt ? new Date(image.updatedAt).toLocaleString() : '—'}</td>
      <td><button onClick={() => void post({ op: 'syncImage', imageId: image.id }, `sync ${image.name}`)}>sync</button></td>
    </tr>
  );
}

export function ImagesCard({ imgs, post, onImport }: {
  imgs: Img[]; post: Post; onImport: (id: string, name: string, file: File | null, close: () => void) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [imgId, setImgId] = useState('');
  const [imgName, setImgName] = useState('');
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const submitImport = async () => {
    setBusy(true);
    try {
      await onImport(imgId, imgName, imgFile, () => {
        setOpen(false); setImgId(''); setImgName(''); setImgFile(null);
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <BorderBeam size="line" colorVariant="ice" active={imgs.some((image) => image.status === 'downloading')} strength={0.9} theme="dark">
      <Panel
        title="Images"
        sub="qcow2 library, sync and import"
        actions={<button onClick={() => setOpen((prev) => !prev)}>{open ? 'cancel' : 'import image'}</button>}
      >
        <div className="tablewrap">
          <div className="dtable-wrap">
            <table className="dtable">
              <thead><tr><th>name</th><th>status</th><th>size</th><th>sha</th><th>updated</th><th /></tr></thead>
              <tbody>
                {imgs.length === 0 && <tr><td colSpan={6}><Empty icon="hard-drive" text="no images in the library" /></td></tr>}
                {imgs.map((image) => <ImageRow key={image.id} image={image} post={post} />)}
              </tbody>
            </table>
          </div>
          <div className="dtable-foot">
            <span><strong>{imgs.length}</strong> images</span>
            <span><strong>{imgs.filter((image) => image.status === 'ready').length}</strong> ready</span>
          </div>
        </div>
        {open && (
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <label>id<input style={{ width: 160 }} value={imgId} onChange={(event) => setImgId(event.target.value)} placeholder="my-distro-1" className="mono" /></label>
            <label>display name<input style={{ width: 200 }} value={imgName} onChange={(event) => setImgName(event.target.value)} placeholder="optional" /></label>
            <label>qcow2 file<input type="file" accept=".qcow2" onChange={(event) => setImgFile(event.target.files?.[0] ?? null)} /></label>
            <button disabled={busy || !imgId || !imgFile} onClick={() => void submitImport()}>{busy ? 'uploading…' : 'upload'}</button>
          </div>
        )}
      </Panel>
    </BorderBeam>
  );
}
