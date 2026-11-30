import { prisma } from '@/lib/prisma';
import { STAGE1_OPEN, STAGE1_REQUIRED_COUNT, STAGE2_OPEN } from '@/lib/evaluation-flow';

/** True when the participant finished the required stage-1 evaluations. */
export async function hasCompletedStage1(participantId: string) {
  const count = await prisma.evaluation.count({ where: { participantId } });
  return count >= STAGE1_REQUIRED_COUNT;
}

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

/**
 * Post-login / continue destination:
 * stage 1 if open and incomplete → stage 2 if open and incomplete → characters.
 */
export async function resolveParticipantHomePath(participantId: string) {
  if (STAGE1_OPEN && !(await hasCompletedStage1(participantId))) {
    return '/evaluate';
  }
  if (STAGE2_OPEN) {
    if (await hasCompletedStage2(participantId)) return '/characters';
    return '/evaluate/stage-2';
  }
  if (STAGE1_OPEN) return '/evaluate';
  return '/';
}
