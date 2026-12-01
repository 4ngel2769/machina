/**
 * Admin image library: qcow2 images, sync and import.
 */
'use client';

import { ImagesCard } from './card';
import { useAdminImages } from '../use';
import { PageHeader } from '@/app/ui/shell';

export default function AdminImagesPage() {
  const admin = useAdminImages();

  return (
    <>
      <PageHeader
        eyebrow="admin / library"
        title="Images"
        meta="qcow2 library, sync and import"
      />
      <ImagesCard imgs={admin.imgs} post={admin.post} onImport={admin.importImage} />
    </>
  );
}
