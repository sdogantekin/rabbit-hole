import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';

import { DigJourney } from '@/components/dig/DigJourney';
import { DIG_ENABLED, DIG_MAX_DEPTH } from '@/constants/dig';
import { askDailyDigSoon } from '@/lib/daily-dig';
import { requestReviewSoon } from '@/lib/review';
import { useAuthStore } from '@/lib/store/auth-store';
import { useFeedStore } from '@/lib/store/feed-store';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { useDigPathQuery } from '@/lib/supabase/queries/dig';
import { useArticleCacheQuery } from '@/lib/supabase/queries/feed';

// Opened from the feed, from a shared trail's link (app/+native-intent.ts), or from the daily
// notification (components/app-shell/DailyDigSync.tsx).
export default function DigScreen() {
  const params = useLocalSearchParams<{ id: string; to?: string; from?: string; door?: string; x?: string; y?: string }>();
  const pageId = Number(params.id);
  // Where the friend who shared the link ended up.
  const friendEndId = Number(params.to) || undefined;
  const source = params.from === 'row' || params.from === 'pull' || params.from === 'daily' ? params.from : 'link';
  const isFromFeed = source === 'row' || source === 'pull';
  // The door the notification was about.
  const firstDoorId = Number(params.door) || undefined;
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const setPendingDigId = useOnboardingStore((s) => s.setPendingDigId);
  const advanceFeed = useFeedStore((state) => state.advance);
  const article = useArticleCacheQuery(pageId);
  const doors = useDigPathQuery(pageId);

  const doorsByArticle = useMemo(() => {
    const own = doors.data?.get(pageId);
    const first = own?.find((door) => door.article.pageId === firstDoorId);
    if (!doors.data || !own || !first) return doors.data;
    return new Map(doors.data).set(pageId, [first, ...own.filter((door) => door !== first)]);
  }, [doors.data, pageId, firstDoorId]);

  // No session yet: remember the card so onboarding ends here, like a shared quiz does.
  useEffect(() => {
    if (isInitializing) return;
    if (session) {
      setPendingDigId(null);
      return;
    }
    setPendingDigId(pageId, friendEndId);
    if (router.canGoBack()) router.back();
    else router.replace('/(onboarding)/intro');
  }, [isInitializing, session, pageId, friendEndId, router, setPendingDigId]);

  if (!session) return null;

  // Dig is off, or this card can't be dug into: the article itself is the next best thing.
  if (!DIG_ENABLED || (article.isError && !article.data)) return <Redirect href={`/card/${pageId}`} />;
  if (!isFromFeed && (doors.isError || (doors.data && !doors.data.has(pageId)))) {
    return <Redirect href={`/card/${pageId}`} />;
  }
  // From the feed the article is there already, and the hole opens without waiting for the doors.
  if (!article.data || (!isFromFeed && !doors.data)) return null;

  const leave = (deepest: number) => {
    const isBackToFeed = isFromFeed || !router.canGoBack();
    // One question at a time.
    if (isBackToFeed && !askDailyDigSoon(deepest) && deepest === DIG_MAX_DEPTH) requestReviewSoon();
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/feed');
  };

  return (
    <DigJourney
      // A link to the same card from another friend starts over.
      key={`${pageId}-${friendEndId}`}
      start={{
        pageId,
        title: article.data.title,
        extract: article.data.extract,
        thumbnailUrl: article.data.thumbnail_url,
        sourceUrl: article.data.source_url,
      }}
      doorsByArticle={doorsByArticle}
      friendEndId={friendEndId}
      onRetryDoors={doors.isError ? doors.refetch : undefined}
      source={source}
      isLiked={isFromFeed}
      onEntered={isFromFeed ? advanceFeed : undefined}
      onLeave={leave}
      origin={params.x && params.y ? { x: Number(params.x), y: Number(params.y) } : undefined}
    />
  );
}
