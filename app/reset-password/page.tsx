import { redirect } from 'next/navigation';

// Email password recovery is disabled.
export default function ResetPasswordPage() {
  redirect('/login');
}

/*
import { Suspense } from 'react';
import ResetPasswordClient from '@/components/ResetPasswordClient';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center text-[#6B7280]">در حال بارگذاری...</main>}>
      <ResetPasswordClient />
    </Suspense>
  );
}
*/
