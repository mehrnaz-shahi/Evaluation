import GenreDetailClient from '@/components/GenreDetailClient';

export default async function GenreDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GenreDetailClient id={id} />;
}
