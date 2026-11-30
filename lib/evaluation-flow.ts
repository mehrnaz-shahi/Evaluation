/** Stage 1 evaluation is open for assigned samples. */
export const STAGE1_OPEN = true;
export const SIGNUP_OPEN = true;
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
  if (STAGE1_OPEN) return '/evaluate';
  if (STAGE2_OPEN) return '/evaluate/stage-2';
  return '/';
}

/** Short login/register CTA for participant-facing pages. */
export function participantEntryCta() {
  if (SIGNUP_OPEN && STAGE1_OPEN) return 'شروع مرحله اول';
  if (STAGE1_OPEN) return 'ورود به مرحله اول';
  if (STAGE2_OPEN) return 'ورود به مرحله دوم';
  return 'ورود';
}

/** Hint under the login heading. */
export function participantLoginHint() {
  if (STAGE1_OPEN) {
    return 'برای شروع یا ادامه ارزیابی مرحله اول، با نام کاربری وارد حساب خود شوید.';
  }
  if (STAGE2_OPEN) {
    return 'برای ادامه مرحله دوم ارزیابی، با نام کاربری وارد حساب خود شوید.';
  }
  return 'برای ورود به حساب خود، نام کاربری و رمز عبور را وارد کنید.';
}

/** Warning when signup is closed (only shown on login). */
export function signupClosedNotice() {
  if (SIGNUP_OPEN) return null;
  if (STAGE1_OPEN) {
    return 'ثبت‌نام جدید بسته است. فقط شرکت‌کنندگان قبلی می‌توانند وارد شوند و مرحله اول را ادامه دهند.';
  }
  return 'ثبت‌نام جدید و مرحله اول بسته است. فقط شرکت‌کنندگان قبلی می‌توانند وارد شوند و مرحله دوم را ادامه دهند.';
}
