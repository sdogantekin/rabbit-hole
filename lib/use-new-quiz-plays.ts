import { useHintsStore } from '@/lib/store/hints-store';
import type { MyQuiz } from '@/lib/supabase/queries/my-quizzes';

/** How many friends played these shared quizzes since the user last opened them. */
export function useNewQuizPlays(userId: string | undefined): (...quizzes: MyQuiz[]) => number {
  const seen = useHintsStore((s) => (userId ? s.seenQuizPlays[userId] : undefined));

  return (...quizzes) => {
    if (!seen) return 0;
    return quizzes.reduce(
      (sum, { sharedQuizId, friendPlayCount }) =>
        sharedQuizId ? sum + Math.max(0, friendPlayCount - (seen[sharedQuizId] ?? 0)) : sum,
      0,
    );
  };
}
