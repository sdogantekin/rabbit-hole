import { useState } from 'react';
import { Share } from 'react-native';

import { SHARED_QUIZ_LINK_BASE } from '@/constants/quiz';
import { t } from '@/lib/localization';
import { useReviewStore } from '@/lib/store/review-store';
import { useShareQuizMutation } from '@/lib/supabase/queries/shared-quiz';

interface ShareQuizInput {
  quizSessionId: string;
  // Known when the quiz was shared before: the same link is reused without asking the server.
  sharedQuizId?: string | null;
  score: number;
  totalQuestions: number;
}

export function useShareQuiz(userId: string | undefined) {
  const { mutateAsync } = useShareQuizMutation(userId);
  const [isSharing, setIsSharing] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);

  /** False when it failed, or when the user closed the share sheet (only iOS can tell). */
  const shareQuiz = async ({ quizSessionId, sharedQuizId, score, totalQuestions }: ShareQuizInput) => {
    setIsSharing(true);
    let shared = false;
    setShareFailed(false);
    try {
      const id = sharedQuizId ?? (await mutateAsync(quizSessionId)).sharedQuizId;
      const message = t('quiz.shareMessage', { score, total: totalQuestions });
      // Closing the share sheet resolves normally, so a rejection is a real failure.
      const { action } = await Share.share({ message: `${message} ${SHARED_QUIZ_LINK_BASE}?id=${id}` });
      shared = action === Share.sharedAction;
    } catch (err) {
      console.error('[quiz] share failed', err);
      setShareFailed(true);
      useReviewStore.getState().markError();
    }
    setIsSharing(false);
    return shared;
  };

  return { shareQuiz, isSharing, shareFailed };
}
