import CharactersClient from '@/components/CharactersClient';
import { getParticipant } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'شخصیت‌های صوتی | کتاب‌صوتی',
  description: 'شش شخصیت صوتی پژوهش را در یک کاروسل فن‌کارت ببینید.',
};

export default async function CharactersPage() {
  const participant = await getParticipant().catch(() => null);

  return (
    <CharactersClient
      userCharacter={participant?.voiceCharacter ?? null}
      session={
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
