import * as Notifications from 'expo-notifications';
import { useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncDailyDig } from '@/lib/daily-dig';
import { useAuthStore } from '@/lib/store/auth-store';
import { useDailyDigStore } from '@/lib/store/daily-dig-store';

// Nothing appears while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Renders nothing: renews the plan of daily notifications whenever the app is opened, and opens the
// card of the one that was tapped.
export function DailyDigSync() {
  const router = useRouter();
  const segments: string[] = useSegments();
  const isLoaded = useDailyDigStore((s) => s.isLoaded);
  const userId = useAuthStore((s) => s.session?.user.id);
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!isLoaded) return;
    syncDailyDig();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncDailyDig();
    });
    return () => subscription.remove();
  }, [isLoaded, userId]);

  // On a cold start the first screens redirect to the feed; opening the card before that would lose it.
  const isReady = isLoaded && !!userId && segments.length > 0 && segments[0] !== '(onboarding)';

  useEffect(() => {
    if (!response || !isReady) return;
    const { identifier, content } = response.notification.request;
    const { pageId, doorId } = content.data ?? {};
    Notifications.clearLastNotificationResponse();
    // Android can hand over the same tap again when the app restarts.
    if (typeof pageId !== 'number' || identifier === useDailyDigStore.getState().openedId) return;
    useDailyDigStore.setState({ openedId: identifier });
    router.push({ pathname: '/dig/[id]', params: { id: pageId, from: 'daily', door: Number(doorId) } });
  }, [response, isReady, router]);

  return null;
}
