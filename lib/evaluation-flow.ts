/** Stage 1 is closed; participants continue on stage 2 only. */
export const STAGE1_OPEN = false;
export const SIGNUP_OPEN = false;
export const STAGE2_OPEN = true;

export const STAGE1_REQUIRED_COUNT = 4;

/**
 * Stage 2 login-free preview. Controlled only by STAGE2_DEV_PREVIEW env.
 * Always false in production, even if the env var is set.
 */
export function isStage2DevPreview() {
  if (process.env.NODE_ENV === 'production') return false;
  const flag = process.env.STAGE2_DEV_PREVIEW?.trim().toLowerCase();
  return flag === 'true' || flag === '1';
}

export function participantHomePath() {
  return STAGE2_OPEN ? '/evaluate/stage-2' : '/evaluate';
}
