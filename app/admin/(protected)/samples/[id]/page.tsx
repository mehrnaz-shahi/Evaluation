import SampleDetailClient from '@/components/SampleDetailClient';

export default async function SampleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SampleDetailClient id={id} />;
}
