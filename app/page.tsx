import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import IntroLanding from '@/components/IntroLanding';
import { PARTICIPANT_COOKIE, getParticipant } from '@/lib/session';
import { participantHomePath } from '@/lib/evaluation-flow';

export default async function HomePage() {
  const cookieStore = await cookies();
  if (cookieStore.get(PARTICIPANT_COOKIE)?.value) {
    const participant = await getParticipant();
    if (participant) redirect(participantHomePath());
  }
  return <IntroLanding />;
}
