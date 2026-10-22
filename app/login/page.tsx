import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { PARTICIPANT_COOKIE, getParticipant } from '@/lib/session';
import { participantHomePath } from '@/lib/evaluation-flow';
import UserAuth from '@/components/UserAuth';

export default async function LoginPage() {
  const cookieStore = await cookies();
  if (cookieStore.get(PARTICIPANT_COOKIE)?.value) {
    const participant = await getParticipant();
    if (participant) redirect(participantHomePath());
  }
  return <UserAuth />;
}
