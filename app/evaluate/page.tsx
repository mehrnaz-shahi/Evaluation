import { redirect } from 'next/navigation';
import EvaluationClient from '@/components/EvaluationClient';
import { getParticipant } from '@/lib/session';

export default async function Page() {
  const participant = await getParticipant();
  if (!participant?.name.trim()) redirect('/');
  return <EvaluationClient name={participant.name} username={participant.username || participant.publicId} />;
}
