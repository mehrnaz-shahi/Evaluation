import BookRecommendationsClient from '@/components/BookRecommendationsClient';

export const metadata = {
  title: 'پیشنهاد کتاب صوتی | شخصیت صوتی تو',
  description: 'پیشنهادهای کتاب صوتی متناسب با سبک شنیداری و شخصیت صوتی شما.',
};

export default function RecommendationsPage() {
  return <BookRecommendationsClient />;
}
