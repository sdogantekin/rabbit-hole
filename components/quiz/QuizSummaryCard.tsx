import { Pressable, Text, View } from 'react-native';

import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

interface PrimaryAction {
  label: string;
  onPress: () => void;
  icon?: 'share-outline';
  disabled?: boolean;
  errorMessage?: string;
}

interface QuizSummaryCardProps {
  score: number;
  totalQuestions: number;
  xpAwarded: number;
  onDone: () => void;
  // Sharing your own quiz, or the leaderboard of a shared one. The card's one filled button.
  primaryAction?: PrimaryAction;
  onReview?: () => void;
}

export function QuizSummaryCard({ score, totalQuestions, xpAwarded, onDone, primaryAction, onReview }: QuizSummaryCardProps) {
  const accuracy = totalQuestions > 0 ? score / totalQuestions : 0;
  const headline =
    accuracy >= 0.8
      ? t('quiz.resultHeadline.great')
      : accuracy >= 0.5
        ? t('quiz.resultHeadline.good')
        : t('quiz.resultHeadline.keepGoing');

  return (
    <View style={styles.container}>
      <View style={styles.scoreCircle}>
        <Text style={styles.scoreText}>
          {score}/{totalQuestions}
        </Text>
      </View>
      <Text style={styles.headline}>{headline}</Text>
      <View style={styles.xpPill}>
        <Text style={styles.xpText}>{t('quiz.xpAwarded', { xp: xpAwarded })}</Text>
      </View>
      {primaryAction ? (
        <Pressable onPress={primaryAction.onPress} disabled={primaryAction.disabled} style={styles.primaryButton}>
          {primaryAction.icon ? <Ionicons name={primaryAction.icon} size={20} color="#fff" /> : null}
          <Text style={styles.primaryButtonText}>{primaryAction.label}</Text>
        </Pressable>
      ) : null}
      {primaryAction?.errorMessage ? <Text style={styles.errorText}>{primaryAction.errorMessage}</Text> : null}
      {onReview ? (
        <Pressable onPress={onReview} style={styles.reviewButton}>
          <Text style={styles.reviewButtonText}>{t('quiz.reviewCta')}</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={onDone} style={styles.doneButton}>
        <Text style={styles.doneButtonText}>{t('quiz.doneCta')}</Text>
      </Pressable>
    </View>
  );
}

const styles = {
  container: { alignItems: 'center' as const, gap: 16, paddingTop: 24 },
  scoreCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.neutralWashStrong,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  scoreText: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink },
  headline: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink },
  xpPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 100,
    backgroundColor: colors.badgeEarnedBg,
  },
  xpText: { fontFamily: fonts.sansBold, fontSize: 13, color: colors.accentStrong },
  primaryButton: {
    width: '100%' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    padding: 18,
    borderRadius: 14,
    backgroundColor: colors.accentStrong,
    marginTop: 8,
  },
  primaryButtonText: { fontFamily: fonts.sansBold, fontSize: 17, color: '#fff' },
  reviewButton: {
    width: '100%' as const,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.neutralWashStrong,
    alignItems: 'center' as const,
  },
  reviewButtonText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink },
  errorText: { fontFamily: fonts.sans, fontSize: 13, color: colors.negative },
  doneButton: {
    width: '100%' as const,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center' as const,
  },
  doneButtonText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink },
};
