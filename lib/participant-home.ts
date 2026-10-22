import { prisma } from '@/lib/prisma';
import { STAGE2_OPEN } from '@/lib/evaluation-flow';

/** True when the participant finished every assigned active stage-2 group. */
export async function hasCompletedStage2(participantId: string) {
  const assignments = await prisma.participantStage2GroupAssignment.findMany({
    where: { participantId, group: { isActive: true } },
    select: { groupId: true },
  });
  if (assignments.length === 0) return false;

  const groupIds = assignments.map((item) => item.groupId);
  const evaluationCount = await prisma.stage2Evaluation.count({
    where: { participantId, groupId: { in: groupIds } },
  });
  return evaluationCount >= groupIds.length;
}

/** Post-login / continue destination: characters if stage 2 is done, else stage 2. */
export async function resolveParticipantHomePath(participantId: string) {
  if (!STAGE2_OPEN) return '/evaluate';
  if (await hasCompletedStage2(participantId)) return '/characters';
  return '/evaluate/stage-2';
}
