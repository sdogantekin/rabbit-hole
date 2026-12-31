import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeaderboardNameSheet } from '@/components/quiz/LeaderboardNameSheet';
import { LeaderboardRows } from '@/components/quiz/LeaderboardRows';
import { QuizListStatus } from '@/components/quiz/QuizListStatus';
import { ReviewQuestionCard } from '@/components/quiz/ReviewQuestionCard';
import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { formatDate, t } from '@/lib/localization';
import { useAuthStore } from '@/lib/store/auth-store';
import { useHintsStore } from '@/lib/store/hints-store';
import { useQuizReviewQuery } from '@/lib/supabase/queries/my-quizzes';
import { useLeaderboardQuery } from '@/lib/supabase/queries/shared-quiz';
import { useLeaderboardNameAsk } from '@/lib/use-leaderboard-name-ask';
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return';
import { useShareQuiz } from '@/lib/use-share-quiz';

export default function QuizReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((s) => s.session)?.user.id;

  const { data: quiz, isError, isFetching, refetch } = useQuizReviewQuery(id, userId);
  const leaderboard = useLeaderboardQuery(quiz?.sharedQuizId ?? undefined, userId);
  const { shareQuiz, isSharing, shareFailed } = useShareQuiz(userId);
  const { askName, sheetProps } = useLeaderboardNameAsk(userId);
  useRefreshOnReturn('quiz-review', 'shared-quiz-leaderboard');

  const friendCount = leaderboard.data?.filter((row) => !row.isYou).length;
  const friendsHavePlayed = !!friendCount;

  // The scores are on the screen now, so they are no longer new in the list.
  const sharedQuizId = quiz?.sharedQuizId;
  const markQuizPlaysSeen = useHintsStore((s) => s.markQuizPlaysSeen);
  useEffect(() => {
    if (userId && sharedQuizId && friendCount !== undefined) markQuizPlaysSeen(userId, sharedQuizId, friendCount);
  }, [userId, sharedQuizId, friendCount, markQuizPlaysSeen]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.appBackground, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 18, marginBottom: 8 }}>
        <Pressable onPress={() => router.back()} accessibilityLabel={t('quiz.backCta')} style={styles.backButton}>
          <Ionicons name="chevron-back" size={20} color={colors.inkSecondary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 + insets.bottom, gap: 22 }}>
        {isError ? (
          <QuizListStatus isError isFetching={isFetching} message={t('quiz.reviewError')} onRetry={refetch} />
        ) : null}
        {!quiz && !isError ? <Text style={styles.mutedText}>{t('quiz.listLoading')}</Text> : null}

        {quiz ? (
          <>
            <View style={{ gap: 6 }}>
              <Text style={styles.title}>{quiz.title ?? t('quiz.ownQuizTitle')}</Text>
              <Text style={styles.mutedText}>
                {formatDate(quiz.completedAt)} · {t('quiz.scoredLabel', { score: quiz.score, total: quiz.totalQuestions })}
              </Text>
            </View>

            <View style={{ gap: 8 }}>
              <Pressable
                onPress={async () => {
                  const shared = await shareQuiz({
                    quizSessionId: id,
                    sharedQuizId: quiz.sharedQuizId,
                    score: quiz.score,
                    totalQuestions: quiz.totalQuestions,
                  });
                  if (shared) askName();
                }}
                disabled={isSharing}
                style={styles.shareButton}
              >
                <Text style={styles.shareButtonText}>{isSharing ? t('quiz.sharing') : t('quiz.shareCta')}</Text>
              </Pressable>
              {shareFailed ? <Text style={styles.errorText}>{t('quiz.shareError')}</Text> : null}
            </View>

            {quiz.sharedQuizId ? (
              <View>
                <Text style={styles.sectionTitle}>{t('quiz.friendScoresTitle')}</Text>
                <QuizListStatus
                  isError={leaderboard.isError}
                  isFetching={leaderboard.isFetching}
                  message={t('quiz.scoresError')}
                  onRetry={leaderboard.refetch}
                />
                {friendsHavePlayed ? (
                  <LeaderboardRows rows={leaderboard.data ?? []} />
                ) : leaderboard.data ? (
                  <Text style={styles.mutedText}>{t('quiz.noPlaysYet')}</Text>
                ) : leaderboard.isError ? null : (
                  <Text style={styles.mutedText}>{t('quiz.leaderboardLoading')}</Text>
                )}
              </View>
            ) : null}

            <View>
              <Text style={styles.sectionTitle}>{t('quiz.questionsTitle')}</Text>
              <View style={{ gap: 10 }}>
                {quiz.questions.map((question, index) => (
                  <ReviewQuestionCard
                    key={question.id}
                    question={question}
                    number={index + 1}
                    onOpenArticle={() => router.push(`/card/${question.articlePageId}`)}
                  />
                ))}
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>

      <LeaderboardNameSheet {...sheetProps} />
    </View>
  );
}

const styles = {
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  title: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 28, color: colors.ink },
  mutedText: { fontFamily: fonts.sans, fontSize: 13, color: colors.inkMuted },
  errorText: { fontFamily: fonts.sans, fontSize: 13, color: colors.negative, textAlign: 'center' as const },
  sectionTitle: { fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink, marginBottom: 10 },
  shareButton: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: 'center' as const,
  },
  shareButtonText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.accentStrong },
};
