import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { DigJourney } from '@/components/dig/DigJourney';
import { DIG_ENABLED } from '@/constants/dig';
import { useFeedStore } from '@/lib/store/feed-store';
import { useDigPathQuery } from '@/lib/supabase/queries/dig';
import { useArticleCacheQuery } from '@/lib/supabase/queries/feed';

// Opened from the feed; a deep link works too.
export default function DigScreen() {
  const params = useLocalSearchParams<{ id: string; from?: string; x?: string; y?: string }>();
  const pageId = Number(params.id);
  const isFromFeed = params.from === 'feed';
  const router = useRouter();
  const advanceFeed = useFeedStore((state) => state.advance);
  const article = useArticleCacheQuery(pageId);
  const doors = useDigPathQuery(pageId);

  // Dig is off, or this card can't be dug into: the article itself is the next best thing.
  if (!DIG_ENABLED || (article.isError && !article.data)) return <Redirect href={`/card/${pageId}`} />;
  if (!isFromFeed && (doors.isError || (doors.data && !doors.data.has(pageId)))) {
    return <Redirect href={`/card/${pageId}`} />;
  }
  // From the feed the article is there already, and the hole opens without waiting for the doors.
  if (!article.data || (!isFromFeed && !doors.data)) return null;

  return (
    <DigJourney
      start={{
        pageId,
        title: article.data.title,
        extract: article.data.extract,
        thumbnailUrl: article.data.thumbnail_url,
        sourceUrl: article.data.source_url,
      }}
      doorsByArticle={doors.data}
      onRetryDoors={doors.isError ? doors.refetch : undefined}
      isLiked={isFromFeed}
      onEntered={isFromFeed ? advanceFeed : undefined}
      onLeave={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/feed'))}
      origin={params.x && params.y ? { x: Number(params.x), y: Number(params.y) } : undefined}
    />
  );
}
