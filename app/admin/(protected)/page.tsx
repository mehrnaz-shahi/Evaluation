import { Suspense } from 'react';
import AdminClient from '@/components/AdminClient';

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center text-[#6B7280]">در حال بارگذاری...</main>}>
      <AdminClient />
    </Suspense>
  );
}
