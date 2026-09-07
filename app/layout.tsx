import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata={title:'کتاب‌صوتی | ارزیابی شنیداری',description:'تجربه شنیدن و ثبت نظر درباره نمونه‌های کتاب صوتی'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fa" dir="rtl"><body>{children}</body></html>}
