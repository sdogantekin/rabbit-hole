import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';

import { AppHeader } from '@/components/app-shell/AppHeader';
import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { useAuthStore } from '@/lib/store/auth-store';
import { useHintsStore } from '@/lib/store/hints-store';

export default function TabsLayout() {
  const session = useAuthStore((state) => state.session);
  const userId = session?.user.id;
  // Comes with the "first quiz is ready" message (components/quiz/FirstQuizHint.tsx) and outlasts it.
  const hasQuizDot = useHintsStore((state) => !!userId && state.firstQuizHint[userId] === 'shown');
  const markQuizTabOpened = useHintsStore((state) => state.markQuizTabOpened);

  if (!session) {
    return <Redirect href="/(onboarding)/intro" />;
  }

  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.borderStrong,
        tabBarLabelStyle: { fontFamily: fonts.sansSemiBold, fontSize: 10.5 },
        tabBarStyle: { backgroundColor: colors.surfaceMuted, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: t('tabs.feed'),
          tabBarIcon: ({ color, size }) => <Ionicons name="albums-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="quiz"
        listeners={{ focus: () => userId && markQuizTabOpened(userId) }}
        options={{
          title: t('tabs.quiz'),
          tabBarIcon: ({ color, size }) => (
            <View>
              <Ionicons name="school-outline" size={size} color={color} />
              {hasQuizDot ? <View style={styles.dot} /> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = {
  dot: {
    position: 'absolute' as const,
    top: 0,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
};
