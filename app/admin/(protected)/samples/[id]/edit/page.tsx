import { notFound } from 'next/navigation';
import SampleFormClient from '@/components/SampleFormClient';
import { prisma } from '@/lib/prisma';

export default async function EditSamplePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sample = await prisma.audiobookSample.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      author: true,
      translator: true,
      narrator: true,
      genreId: true,
      stage: true,
      audioUrl: true,
    },
  });
  if (!sample) notFound();
  return (
    <SampleFormClient
      mode="edit"
      sampleId={sample.id}
      initial={{
        title: sample.title,
        description: sample.description ?? '',
        author: sample.author ?? '',
        translator: sample.translator ?? '',
        narrator: sample.narrator ?? '',
        genreId: sample.genreId,
        stage: sample.stage,
        audioUrl: sample.audioUrl,
      }}
    />
  );
}
