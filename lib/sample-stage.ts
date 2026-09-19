export const EVALUATION_STAGE = 1;
export const PERSONAL_STAGE = 2;
export const STAGE2_SAMPLE_COUNT = 2;

export function parseSampleStage(value: unknown) {
  return Number(value) === PERSONAL_STAGE ? PERSONAL_STAGE : EVALUATION_STAGE;
}

export function sampleStageLabel(stage: number) {
  return stage === PERSONAL_STAGE ? 'مرحله دوم' : 'مرحله اول';
}
