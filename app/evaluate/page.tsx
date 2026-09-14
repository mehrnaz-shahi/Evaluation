import { redirect } from 'next/navigation';
import EvaluationClient from '@/components/EvaluationClient';
import { getParticipant } from '@/lib/session';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const participant = await getParticipant();
  if (!participant) redirect('/login');
  const params = await searchParams;
  return (
    <EvaluationClient
      name={participant.name}
      username={participant.username || participant.publicId}
      startAtFirst={params.start === '0'}
    />
  );
}
