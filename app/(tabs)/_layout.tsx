import { Redirect, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/app-shell/AppHeader';
import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { useAuthStore } from '@/lib/store/auth-store';
import { useHintsStore } from '@/lib/store/hints-store';
import { useMyQuizzesQuery } from '@/lib/supabase/queries/my-quizzes';
import { useNewQuizPlays } from '@/lib/use-new-quiz-plays';
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return';

export default function TabsLayout() {
  const session = useAuthStore((state) => state.session);
  const userId = session?.user.id;
  // Comes with the "first quiz is ready" message (components/quiz/FirstQuizHint.tsx) and outlasts it.
  const hasFirstQuizDot = useHintsStore((state) => !!userId && state.firstQuizHint[userId] === 'shown');
  const markQuizTabOpened = useHintsStore((state) => state.markQuizTabOpened);

  // Friends played a shared quiz: the dot stays until that quiz is opened.
  const isHintsLoaded = useHintsStore((state) => state.isLoaded);
  const syncQuizPlays = useHintsStore((state) => state.syncQuizPlays);
  const { data: myQuizzes } = useMyQuizzesQuery(userId);
  const countNewPlays = useNewQuizPlays(userId);
  useRefreshOnReturn('my-quizzes');
  useEffect(() => {
    if (isHintsLoaded && userId && myQuizzes) syncQuizPlays(userId, myQuizzes);
  }, [isHintsLoaded, userId, myQuizzes, syncQuizPlays]);

  const hasQuizDot = hasFirstQuizDot || countNewPlays(...(myQuizzes ?? [])) > 0;

  if (!session) {
    return <Redirect href="/(onboarding)/intro" />;
  }

  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarLabelStyle: { fontFamily: fonts.sansSemiBold, fontSize: 11.5 },
        // The bar has a fixed height. iOS never scales these labels either.
        tabBarAllowFontScaling: false,
        tabBarStyle: { backgroundColor: colors.surfaceMuted, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: t('tabs.feed'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'albums' : 'albums-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="quiz"
        listeners={{ focus: () => userId && markQuizTabOpened(userId) }}
        options={{
          title: t('tabs.quiz'),
          tabBarIcon: ({ color, size, focused }) => (
            <View>
              <Ionicons name={focused ? 'school' : 'school-outline'} size={size} color={color} />
              {hasQuizDot ? (
                <View style={styles.dotGap}>
                  <View style={styles.dot} />
                </View>
              ) : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = {
  // Keeps the icon's lines away from the dot.
  dotGap: {
    position: 'absolute' as const,
    top: -2,
    right: -5,
    padding: 2,
    borderRadius: 6,
    backgroundColor: colors.surfaceMuted,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
};
