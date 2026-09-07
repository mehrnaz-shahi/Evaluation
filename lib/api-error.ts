export function prismaErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: string }).code);
    if (code === 'P2002') return 'این نام کاربری قبلاً ثبت شده است.';
    if (code === 'P2021' || code === 'P2022') return 'پایگاه داده با نسخه برنامه هم‌خوان نیست. دستور npx prisma migrate deploy را روی سرور اجرا کنید.';
    if (code === 'P1000' || code === 'P1001' || code === 'P1017') return 'اتصال به پایگاه داده برقرار نشد.';
  }
  return fallback;
}
