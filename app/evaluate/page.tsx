import { redirect } from 'next/navigation';
import EvaluationClient from '@/components/EvaluationClient';
import ProfileSetup from '@/components/ProfileSetup';
import { hasDemographics } from '@/lib/profile';
import { getParticipant } from '@/lib/session';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const participant = await getParticipant();
  if (!participant) redirect('/login');
  if (!hasDemographics(participant)) {
    return <ProfileSetup name={participant.name || participant.username || 'دوست عزیز'} />;
  }
  const params = await searchParams;
  return (
    <EvaluationClient
      name={participant.name}
      username={participant.username || participant.publicId}
      startAtFirst={params.start === '0'}
    />
  );
}
