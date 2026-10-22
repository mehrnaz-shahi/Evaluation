import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Stage2Client from '@/components/Stage2Client';
import { PROFILE_SETUP_COOKIE, getParticipant } from '@/lib/session';
import { needsProfileSetup } from '@/lib/profile';
import { STAGE2_OPEN } from '@/lib/evaluation-flow';

export default async function Stage2Page() {
  if (!STAGE2_OPEN) redirect('/');

  const participant = await getParticipant();
  if (!participant) redirect('/login');

  const cookieStore = await cookies();
  const profileDoneFor = cookieStore.get(PROFILE_SETUP_COOKIE)?.value;
  if (needsProfileSetup(participant, profileDoneFor)) redirect('/evaluate');

  return <Stage2Client />;
}
