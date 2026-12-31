import { Pressable, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { formatDate, t } from '@/lib/localization';
import type { MyQuiz } from '@/lib/supabase/queries/my-quizzes';

interface MyQuizRowProps {
  quiz: MyQuiz;
  /** Friends who played it since it was last opened. */
  newPlays: number;
  onPress: () => void;
}

// Shared by the Quiz tab's short list and the full "Your quizzes" screen.
export function MyQuizRow({ quiz, newPlays, onPress }: MyQuizRowProps) {
  const playsLabel =
    quiz.friendPlayCount === 0
      ? t('quiz.noPlaysYet')
      : quiz.friendPlayCount === 1
        ? t('quiz.oneFriendPlayed')
        : t('quiz.friendsPlayed', { count: quiz.friendPlayCount });

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>
          {quiz.title ?? t('quiz.ownQuizTitle')}
        </Text>
        <Text style={styles.subtitle}>
          {formatDate(quiz.completedAt)}
          {quiz.sharedQuizId ? ` · ${playsLabel}` : ''}
        </Text>
      </View>
      {newPlays > 0 ? <Text style={styles.newPlays}>{t('quiz.newPlays', { count: newPlays })}</Text> : null}
      <Text style={styles.score}>
        {quiz.score}/{quiz.totalQuestions}
      </Text>
    </Pressable>
  );
}

const styles = {
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  title: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.ink },
  subtitle: { fontFamily: fonts.sans, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  newPlays: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.accentStrong,
    backgroundColor: colors.badgeEarnedBg,
    borderRadius: 100,
    overflow: 'hidden' as const,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  score: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink },
};
