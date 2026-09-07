function errorCode(error: unknown) {
  if (!error || typeof error !== 'object') return '';
  const record = error as { code?: unknown; errorCode?: unknown };
  return String(record.code || record.errorCode || '');
}

function errorName(error: unknown) {
  return error instanceof Error ? error.name : '';
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : '';
}

export function prismaErrorMessage(error: unknown, fallback: string) {
  const code = errorCode(error);
  const name = errorName(error);
  const text = errorText(error);

  if (code === 'P2002') return 'این نام کاربری قبلاً ثبت شده است.';
  if (code === 'P2021' || code === 'P2022' || text.includes('does not exist') || name === 'PrismaClientValidationError') {
    return 'پایگاه داده با نسخه برنامه هم‌خوان نیست. مهاجرت دیتابیس روی Vercel اجرا نشده است.';
  }
  if (code === 'P1000' || code === 'P1001' || code === 'P1017' || name === 'PrismaClientInitializationError' || text.includes("Can't reach database")) {
    return 'اتصال به پایگاه داده برقرار نشد. مقدار DATABASE_URL را در تنظیمات Vercel بررسی کنید.';
  }
  return fallback;
}
