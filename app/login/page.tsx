import { getParticipant } from '@/lib/session';
import { participantHomePath } from '@/lib/evaluation-flow';
import { resolveParticipantHomePath } from '@/lib/participant-home';
import UserAuth from '@/components/UserAuth';

export default async function LoginPage() {
  const participant = await getParticipant().catch(() => null);
  const continuePath = participant
    ? await resolveParticipantHomePath(participant.id)
    : participantHomePath();

  return (
    <UserAuth
      continuePath={continuePath}
      currentSession={
        participant
          ? {
              username: participant.username,
              name: participant.name,
            }
          : null
      }
    />
  );
}
