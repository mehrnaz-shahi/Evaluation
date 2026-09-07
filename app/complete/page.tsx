import Link from 'next/link';

export default function Complete() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="soft-shadow max-w-xl rounded-[2rem] bg-white p-10 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#3949AB]/10 text-4xl text-[#3949AB]">✓</div>
        <h1 className="mt-6 text-3xl font-bold">ممنون از وقتی که گذاشتید</h1>
        <p className="mt-4 leading-8 text-[#6B7280]">ارزیابی شما با موفقیت ثبت شد. برای ورود دوباره از شناسه پروفایل خود استفاده کنید.</p>
        <Link href="/" className="mt-7 inline-flex rounded-2xl bg-[#3949AB] px-7 py-3 font-bold text-white">بازگشت</Link>
      </div>
    </main>
  );
}
