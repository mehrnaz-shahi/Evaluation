import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, isValidAdminToken } from '@/lib/admin';
import AdminLogin from '@/components/AdminLogin';

export default async function AdminLoginPage() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (isValidAdminToken(token)) redirect('/admin');
  return <AdminLogin />;
}
