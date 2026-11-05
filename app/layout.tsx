import { Vazirmatn } from 'next/font/google';
import './globals.css';
import type { Metadata } from 'next';
import ToastHost from '@/components/ToastHost';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800', '900'],
  display: 'swap',
  variable: '--font-vazirmatn',
});

export const metadata: Metadata = {
  title: 'کتاب‌صوتی | ارزیابی شنیداری',
  description: 'تجربه شنیدن و ثبت نظر درباره نمونه‌های کتاب صوتی',
  icons: {
    icon: '/icon.jpg',
    apple: '/icon.jpg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${vazirmatn.className}`} suppressHydrationWarning>
      <body className={vazirmatn.className} suppressHydrationWarning>
        {children}
        <ToastHost />
      </body>
    </html>
  );
}
