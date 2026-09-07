import { Vazirmatn } from 'next/font/google';
import './globals.css';
import type { Metadata } from 'next';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'کتاب‌صوتی | ارزیابی شنیداری',
  description: 'تجربه شنیدن و ثبت نظر درباره نمونه‌های کتاب صوتی',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.className}>
      <body>{children}</body>
    </html>
  );
}
