import { Redirect, useLocalSearchParams } from 'expo-router';

import { DigJourney } from '@/components/dig/DigJourney';
import { DIG_ENABLED } from '@/constants/dig';
import { useFeedStore } from '@/lib/store/feed-store';
import { useDigQuery } from '@/lib/supabase/queries/dig';

// Opened from the feed only. The redirect covers a deep link, and store builds.
export default function DigScreen() {
  const { id, x, y } = useLocalSearchParams<{ id: string; x?: string; y?: string }>();
  const start = useFeedStore((state) => state.deck.find((card) => card.pageId === Number(id)));
  const { data: dig } = useDigQuery();

  if (!DIG_ENABLED || !start || !dig) return <Redirect href="/" />;
  return (
    <DigJourney
      start={start}
      doorsByArticle={dig.doorsByArticle}
      origin={x && y ? { x: Number(x), y: Number(y) } : undefined}
    />
  );
}
