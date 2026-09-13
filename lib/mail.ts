// Email password recovery is disabled.
export async function sendPasswordResetEmail(_to: string, resetUrl: string) {
  return { sent: false as const, resetUrl };
}

export function resetPasswordUrl(_token: string, _requestOrigin?: string) {
  return '';
}

/*
import { Resend } from 'resend';
// import nodemailer from 'nodemailer';

function appUrl(requestOrigin?: string) {
  return (process.env.APP_URL || requestOrigin || '').replace(/\/$/, '');
}

function emailHtml(resetUrl: string) {
  return `
    <p>برای تعیین رمز عبور جدید روی لینک زیر بزنید. این لینک تا یک ساعت معتبر است.</p>
    <p><a href="${resetUrl}">${resetUrl}</a></p>
    <p>اگر این درخواست از طرف شما نبوده، این پیام را نادیده بگیرید.</p>
  `;
}

async function sendWithResend(apiKey: string, from: string, to: string, resetUrl: string) {
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to,
    subject: 'بازیابی رمز عبور ارزیابی کتاب صوتی',
    html: emailHtml(resetUrl),
  });

  if (error) {
    console.error('resend failed', error);
    throw new Error(error.message || 'ارسال ایمیل بازیابی انجام نشد.');
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || 'onboarding@resend.dev';

  if (resendKey) {
    await sendWithResend(resendKey, from, to, resetUrl);
    return { sent: true as const, resetUrl };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('ارسال ایمیل پیکربندی نشده است. RESEND_API_KEY را تنظیم کنید.');
  }

  console.log(`[dev] password reset for ${to}: ${resetUrl}`);
  return { sent: false as const, resetUrl };
}

export function resetPasswordUrl(token: string, requestOrigin?: string) {
  return `${appUrl(requestOrigin)}/reset-password?token=${encodeURIComponent(token)}`;
}
*/
