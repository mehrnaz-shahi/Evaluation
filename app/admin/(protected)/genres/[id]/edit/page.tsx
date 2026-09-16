import { notFound } from 'next/navigation';
import GenreFormClient from '@/components/GenreFormClient';
import { prisma } from '@/lib/prisma';

export default async function EditGenrePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const genre = await prisma.genre.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!genre) notFound();
  return <GenreFormClient mode="edit" genreId={genre.id} initialName={genre.name} />;
}
