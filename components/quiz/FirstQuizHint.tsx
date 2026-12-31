import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { FIRST_QUIZ_HINT_CARDS, MIN_LIKES_TO_UNLOCK_QUIZ } from '@/constants/quiz';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { useAuthStore } from '@/lib/store/auth-store';
import { useBadgeCelebrationStore } from '@/lib/store/badge-celebration-store';
import { useDailyDigStore } from '@/lib/store/daily-dig-store';
import { useHintsStore } from '@/lib/store/hints-store';
import { useLevelUpStore } from '@/lib/store/level-up-store';
import { useReviewStore } from '@/lib/store/review-store';
import { useMyQuizzesQuery } from '@/lib/supabase/queries/my-quizzes';
import { useSavedArticlesQuery } from '@/lib/supabase/queries/saved-articles';
import { usePlayedSharedQuizzesQuery } from '@/lib/supabase/queries/shared-quiz';

// Longer than the rating request and the Daily dig question wait after a dig, so they go first.
const DELAY_MS = 1500;

// Below the feed's buttons, once per user: enough likes for a quiz, and never took one.
export function FirstQuizHint() {
  const router = useRouter();
  const isOnFeed = usePathname() === '/feed';
  const userId = useAuthStore((s) => s.session?.user.id);
  const isLoaded = useHintsStore((s) => s.isLoaded);
  const hintState = useHintsStore((s) => (userId ? s.firstQuizHint[userId] : undefined));
  const markShown = useHintsStore((s) => s.markFirstQuizHintShown);
  const swipes = useReviewStore((s) => s.swipes);
  const [shownAtSwipe, setShownAtSwipe] = useState<number | null>(null);

  const hasBadge = useBadgeCelebrationStore((s) => s.pendingBadgeIds.length > 0);
  const hasLevelUp = useLevelUpStore((s) => s.newLevel !== null);
  const isAskingDailyDig = useDailyDigStore((s) => s.isPromptOpen);
  const isAskingReview = useReviewStore((s) => s.isAsking);
  const isFree = isOnFeed && !hasBadge && !hasLevelUp && !isAskingDailyDig && !isAskingReview;

  // Nothing is looked up any more once the message was shown.
  const candidateId = isLoaded && !hintState ? userId : undefined;
  const saved = useSavedArticlesQuery(candidateId);
  const hasEnoughLikes = !!candidateId && (saved.data?.length ?? 0) >= MIN_LIKES_TO_UNLOCK_QUIZ;
  const ownQuizzes = useMyQuizzesQuery(hasEnoughLikes ? candidateId : undefined);
  const playedQuizzes = usePlayedSharedQuizzesQuery(hasEnoughLikes ? candidateId : undefined);
  const isDue = hasEnoughLikes && ownQuizzes.data?.length === 0 && playedQuizzes.data?.length === 0;

  useEffect(() => {
    if (!userId || !isDue || !isFree) return;
    const timer = setTimeout(() => {
      setShownAtSwipe(useReviewStore.getState().swipes);
      markShown(userId);
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [userId, isDue, isFree, markShown]);

  const isVisible =
    isFree && hintState === 'shown' && shownAtSwipe !== null && swipes - shownAtSwipe < FIRST_QUIZ_HINT_CARDS;
  if (!isVisible) return null;

  return (
    <Animated.View entering={FadeIn} style={styles.row} accessibilityLiveRegion="polite">
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{t('feed.firstQuiz.title')}</Text>
        <Text style={styles.body}>{t('feed.firstQuiz.body')}</Text>
      </View>
      <Pressable
        onPress={() => router.navigate('/(tabs)/quiz')}
        accessibilityRole="button"
        hitSlop={8}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{t('feed.firstQuiz.cta')}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = {
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 10,
    borderRadius: 16,
    backgroundColor: colors.badgeEarnedBg,
  },
  title: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.ink },
  body: { fontFamily: fonts.sans, fontSize: 12.5, color: colors.inkSecondary, marginTop: 1 },
  button: { borderRadius: 100, backgroundColor: colors.accentStrong, paddingHorizontal: 16, paddingVertical: 9 },
  buttonText: { fontFamily: fonts.sansSemiBold, fontSize: 13.5, color: '#fff' },
};
