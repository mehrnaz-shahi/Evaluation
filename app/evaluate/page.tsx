import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ProfileSetup from '@/components/ProfileSetup';
import { needsProfileSetup } from '@/lib/profile';
import { resolveParticipantHomePath } from '@/lib/participant-home';
import { PROFILE_SETUP_COOKIE, getParticipant } from '@/lib/session';

export default async function Page() {
  const participant = await getParticipant();
  if (!participant) redirect('/login');

  const cookieStore = await cookies();
  const profileDoneFor = cookieStore.get(PROFILE_SETUP_COOKIE)?.value;
  if (needsProfileSetup(participant, profileDoneFor)) {
    return <ProfileSetup name={participant.name || participant.username || 'دوست عزیز'} />;
  }

  redirect(await resolveParticipantHomePath(participant.id));
}
