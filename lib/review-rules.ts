// When Google's rating window may be asked for. Kept free of imports so it can be checked on its own.
const MIN_OPEN_DAYS = 2;
const MIN_SWIPES = 15;
const DAYS_BETWEEN_REQUESTS = 45;
const MIN_QUIZ_ACCURACY = 0.8;
const DAY_MS = 24 * 60 * 60 * 1000;

interface ReviewState {
  /** Different days the app was opened on. */
  openDays: number;
  swipes: number;
  /** Epoch milliseconds; null when it was never asked for. */
  lastRequestAt: number | null;
  /** Something went wrong since the app was started. */
  hadError: boolean;
  /** A badge or a new level is about to be shown. */
  isCelebrating: boolean;
}

export function canRequestReview(state: ReviewState, now: number): boolean {
  const { openDays, swipes, lastRequestAt, hadError, isCelebrating } = state;
  return (
    openDays >= MIN_OPEN_DAYS &&
    swipes >= MIN_SWIPES &&
    (lastRequestAt === null || now - lastRequestAt >= DAYS_BETWEEN_REQUESTS * DAY_MS) &&
    !hadError &&
    !isCelebrating
  );
}

export function isGoodQuizResult({ score, totalQuestions }: { score: number; totalQuestions: number }): boolean {
  return totalQuestions > 0 && score / totalQuestions >= MIN_QUIZ_ACCURACY;
}
