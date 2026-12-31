import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MyQuizRow } from '@/components/quiz/MyQuizRow';
import { QuizListStatus } from '@/components/quiz/QuizListStatus';
import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { useAuthStore } from '@/lib/store/auth-store';
import { useMyQuizzesQuery } from '@/lib/supabase/queries/my-quizzes';
import { useNewQuizPlays } from '@/lib/use-new-quiz-plays';
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return';

export default function QuizHistory() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = useAuthStore((s) => s.session);
  const { data: quizzes = [], isError, isLoading, isFetching, refetch } = useMyQuizzesQuery(session?.user.id);
  const countNewPlays = useNewQuizPlays(session?.user.id);
  useRefreshOnReturn('my-quizzes');

  return (
    <View style={{ flex: 1, backgroundColor: colors.appBackground, paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginBottom: 8 }}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel={t('quiz.backCta')}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.06)',
          }}
        >
          <Ionicons name="chevron-back" size={20} color={colors.inkSecondary} />
        </Pressable>
      </View>
      <Text
        style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink, marginBottom: 16, paddingHorizontal: 24 }}
      >
        {t('quiz.yourQuizzesTitle')}
      </Text>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 + insets.bottom, gap: 8 }}>
        <QuizListStatus isError={isError} isFetching={isFetching} message={t('quiz.listError')} onRetry={refetch} />
        {isLoading ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.inkMuted }}>{t('quiz.listLoading')}</Text>
        ) : null}
        {quizzes.map((quiz) => (
          <MyQuizRow
            key={quiz.quizSessionId}
            quiz={quiz}
            newPlays={countNewPlays(quiz)}
            onPress={() => router.push(`/quiz/${quiz.quizSessionId}`)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
