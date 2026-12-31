import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { LeaderboardNameSheet } from '@/components/quiz/LeaderboardNameSheet';
import { LeaderboardSheet } from '@/components/quiz/LeaderboardSheet';
import { MyQuizRow } from '@/components/quiz/MyQuizRow';
import { QuizHomeCard } from '@/components/quiz/QuizHomeCard';
import { QuizListStatus } from '@/components/quiz/QuizListStatus';
import { QuizQuestionCard } from '@/components/quiz/QuizQuestionCard';
import { QuizSummaryCard } from '@/components/quiz/QuizSummaryCard';
import { MIN_LIKES_TO_UNLOCK_QUIZ, RECENT_QUIZZES_COUNT } from '@/constants/quiz';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { requestReviewSoon } from '@/lib/review';
import { isGoodQuizResult } from '@/lib/review-rules';
import { useAuthStore } from '@/lib/store/auth-store';
import { useQuizStore } from '@/lib/store/quiz-store';
import { useMyQuizzesQuery } from '@/lib/supabase/queries/my-quizzes';
import { useCompleteQuizMutation, useGenerateQuizMutation } from '@/lib/supabase/queries/quiz';
import { useSavedArticlesQuery } from '@/lib/supabase/queries/saved-articles';
import { usePlayedSharedQuizzesQuery } from '@/lib/supabase/queries/shared-quiz';
import { useLeaderboardNameAsk } from '@/lib/use-leaderboard-name-ask';
import { useNewQuizPlays } from '@/lib/use-new-quiz-plays';
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return';
import { useShareQuiz } from '@/lib/use-share-quiz';

interface LeaderboardTarget {
  sharedQuizId: string;
  title: string;
}

export default function Quiz() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id;

  const { data: saved = [] } = useSavedArticlesQuery(userId);
  const myQuizzesQuery = useMyQuizzesQuery(userId);
  const playedQuery = usePlayedSharedQuizzesQuery(userId);
  const myQuizzes = myQuizzesQuery.data ?? [];
  const playedSharedQuizzes = playedQuery.data ?? [];
  const countNewPlays = useNewQuizPlays(userId);
  // Otherwise nothing on this screen would explain the dot on the tab.
  const newPlaysBelow = countNewPlays(...myQuizzes.slice(RECENT_QUIZZES_COUNT));
  useRefreshOnReturn('my-quizzes', 'played-shared-quizzes');
  const generateQuiz = useGenerateQuizMutation();
  const completeQuiz = useCompleteQuizMutation(userId);
  const { shareQuiz, isSharing, shareFailed } = useShareQuiz(userId);
  const { askName, sheetProps } = useLeaderboardNameAsk(userId);

  const stage = useQuizStore((s) => s.stage);
  const mode = useQuizStore((s) => s.mode);
  const questions = useQuizStore((s) => s.questions);
  const quizSessionId = useQuizStore((s) => s.quizSessionId);
  const currentIndex = useQuizStore((s) => s.currentIndex);
  const selectedOptionIndex = useQuizStore((s) => s.selectedOptionIndex);
  const answered = useQuizStore((s) => s.answered);
  const answers = useQuizStore((s) => s.answers);
  const result = useQuizStore((s) => s.result);
  const startOwnQuiz = useQuizStore((s) => s.startOwnQuiz);
  const selectOption = useQuizStore((s) => s.selectOption);
  const advance = useQuizStore((s) => s.advance);
  const finish = useQuizStore((s) => s.finish);
  const reset = useQuizStore((s) => s.reset);

  // A shared quiz is always started from the /shared-quiz/[id] route, not here — but the
  // store is global, so if the user switches back to this tab mid-shared-quiz, fall back to
  // the home content here rather than rendering the wrong screen's active/summary state.
  const showHomeContent = stage === 'home' || mode !== 'own';

  const [leaderboardTarget, setLeaderboardTarget] = useState<LeaderboardTarget | null>(null);

  const likedCount = saved.length;
  const isLocked = likedCount < MIN_LIKES_TO_UNLOCK_QUIZ;

  const handleStart = () => {
    generateQuiz.mutate(false, {
      onSuccess: (data) => startOwnQuiz(data.quizSessionId, data.questions),
    });
  };

  const handleNext = () => {
    const isLastQuestion = currentIndex === questions.length - 1;
    if (!isLastQuestion) {
      advance();
      return;
    }
    if (!quizSessionId) return;
    completeQuiz.mutate(
      {
        quizSessionId,
        answers: Object.entries(answers).map(([questionId, answerIndex]) => ({
          questionId,
          selectedOptionIndex: answerIndex,
        })),
      },
      { onSuccess: (data) => finish(data) },
    );
  };

  const handleDone = () => {
    if (result && isGoodQuizResult(result)) requestReviewSoon();
    reset();
  };

  const handleShare = async () => {
    if (!quizSessionId || !result) return;
    if (await shareQuiz({ quizSessionId, score: result.score, totalQuestions: result.totalQuestions })) askName();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.appBackground }}
      contentContainerStyle={{ padding: 20, gap: 22 }}
      // Without this, the first tap on a button in the name sheet only closes the keyboard.
      keyboardShouldPersistTaps="handled">
      {showHomeContent ? (
        <>
          <QuizHomeCard
            likedCount={likedCount}
            minRequired={MIN_LIKES_TO_UNLOCK_QUIZ}
            isLocked={isLocked}
            isLoading={generateQuiz.isPending}
            loadFailed={generateQuiz.isError}
            onStart={handleStart}
          />

          {myQuizzes.length > 0 || !myQuizzesQuery.isSuccess ? (
            <View>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>{t('quiz.yourQuizzesTitle')}</Text>
                {myQuizzes.length > RECENT_QUIZZES_COUNT ? (
                  <Pressable onPress={() => router.push('/quiz/history')} hitSlop={10}>
                    <Text style={styles.listRowCta}>
                      {newPlaysBelow > 0 ? t('quiz.seeAllNewCta', { count: newPlaysBelow }) : t('quiz.seeAllCta')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <QuizListStatus
                isError={myQuizzesQuery.isError}
                isFetching={myQuizzesQuery.isFetching}
                message={t('quiz.listError')}
                onRetry={myQuizzesQuery.refetch}
              />
              {myQuizzesQuery.isLoading ? <Text style={styles.listRowSubtitle}>{t('quiz.listLoading')}</Text> : null}
              <View style={{ gap: 8 }}>
                {myQuizzes.slice(0, RECENT_QUIZZES_COUNT).map((quiz) => (
                  <MyQuizRow
                    key={quiz.quizSessionId}
                    quiz={quiz}
                    newPlays={countNewPlays(quiz)}
                    onPress={() => router.push(`/quiz/${quiz.quizSessionId}`)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {playedSharedQuizzes.length > 0 || playedQuery.isError ? (
            <View>
              <Text style={styles.sectionTitle}>{t('quiz.playedTitle')}</Text>
              <QuizListStatus
                isError={playedQuery.isError}
                isFetching={playedQuery.isFetching}
                message={t('quiz.playedListError')}
                onRetry={playedQuery.refetch}
              />
              <View style={{ gap: 8 }}>
                {playedSharedQuizzes.map((pq) => {
                  const title =
                    pq.title ??
                    (pq.ownerDisplayName
                      ? t('quiz.ownerQuizTitle', { name: pq.ownerDisplayName })
                      : t('quiz.anonymousOwnerTitle'));
                  const fromLabel = pq.ownerDisplayName
                    ? t('quiz.fromLabel', { name: pq.ownerDisplayName })
                    : t('quiz.fromAnonymousLabel');
                  return (
                    <Pressable
                      key={pq.sharedQuizId}
                      onPress={() => setLeaderboardTarget({ sharedQuizId: pq.sharedQuizId, title })}
                      style={styles.listRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listRowTitle} numberOfLines={1}>
                          {title}
                        </Text>
                        <Text style={styles.listRowSubtitle}>
                          {fromLabel} — {t('quiz.scoredLabel', { score: pq.score, total: pq.totalQuestions })}
                        </Text>
                      </View>
                      <Text style={styles.listRowCta}>{t('quiz.leaderboardCta')}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </>
      ) : null}

      {stage === 'active' && mode === 'own' && questions[currentIndex] ? (
        <QuizQuestionCard
          question={questions[currentIndex]}
          questionNumber={currentIndex + 1}
          totalQuestions={questions.length}
          selectedOptionIndex={selectedOptionIndex}
          answered={answered}
          isLastQuestion={currentIndex === questions.length - 1}
          isSubmitting={completeQuiz.isPending}
          onSelectOption={selectOption}
          onNext={handleNext}
        />
      ) : null}

      {stage === 'summary' && mode === 'own' && result ? (
        <QuizSummaryCard
          score={result.score}
          totalQuestions={result.totalQuestions}
          xpAwarded={result.xpAwarded}
          onDone={handleDone}
          primaryAction={{
            label: isSharing ? t('quiz.sharing') : t('quiz.shareCta'),
            onPress: handleShare,
            icon: 'share-outline',
            disabled: isSharing,
            errorMessage: shareFailed ? t('quiz.shareError') : undefined,
          }}
          onReview={quizSessionId ? () => router.push(`/quiz/${quizSessionId}`) : undefined}
        />
      ) : null}

      <LeaderboardSheet
        visible={!!leaderboardTarget}
        sharedQuizId={leaderboardTarget?.sharedQuizId}
        currentUserId={userId}
        title={leaderboardTarget?.title ?? ''}
        onClose={() => setLeaderboardTarget(null)}
      />
      <LeaderboardNameSheet {...sheetProps} />
    </ScrollView>
  );
}

const styles = {
  sectionHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 10,
  },
  sectionTitle: { fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink, marginBottom: 10 },
  listRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  listRowTitle: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.ink },
  listRowSubtitle: { fontFamily: fonts.sans, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  listRowCta: { fontFamily: fonts.sansSemiBold, fontSize: 12.5, color: colors.accentStrong },
};
