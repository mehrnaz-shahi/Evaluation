import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import EvaluationClient from '@/components/EvaluationClient';
import ProfileSetup from '@/components/ProfileSetup';
import { needsProfileSetup } from '@/lib/profile';
import { PROFILE_SETUP_COOKIE, getParticipant } from '@/lib/session';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const participant = await getParticipant();
  if (!participant) redirect('/login');
  const cookieStore = await cookies();
  const profileDoneFor = cookieStore.get(PROFILE_SETUP_COOKIE)?.value;
  if (needsProfileSetup(participant, profileDoneFor)) {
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
