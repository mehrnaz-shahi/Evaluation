/** Stage 1 is closed; participants continue on stage 2 only. */
export const STAGE1_OPEN = false;
export const SIGNUP_OPEN = false;
export const STAGE2_OPEN = true;

export const STAGE1_REQUIRED_COUNT = 4;

export function participantHomePath() {
  return STAGE2_OPEN ? '/evaluate/stage-2' : '/evaluate';
}
