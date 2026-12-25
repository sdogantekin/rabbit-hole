import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { DigFall } from '@/components/dig/DigFall';
import { DigLevel } from '@/components/dig/DigLevel';
import { DigTrail } from '@/components/dig/DigTrail';
import { DIG_MAX_DEPTH } from '@/constants/dig';
import { useFeedStore } from '@/lib/store/feed-store';
import type { FeedCard } from '@/lib/supabase/queries/feed';
import type { DigArticle, DigDoor } from '@/lib/supabase/queries/dig';

export interface DigStop {
  article: DigArticle;
  /** Why the previous article led here; missing on the first stop. */
  hook?: string;
}

interface DigJourneyProps {
  start: FeedCard;
  doorsByArticle: Map<number, DigDoor[]>;
}

export function DigJourney({ start, doorsByArticle }: DigJourneyProps) {
  const router = useRouter();
  const advanceFeed = useFeedStore((state) => state.advance);
  const [path, setPath] = useState<DigStop[]>([{ article: start }]);
  // "opening": the hole is still growing over the feed, which shows through.
  const [view, setView] = useState<'opening' | 'level' | 'trail'>('opening');
  const [nextStop, setNextStop] = useState<DigStop | null>(null);
  const [isFalling, setIsFalling] = useState(true);

  const depth = path.length - 1;
  const found = depth < DIG_MAX_DEPTH ? (doorsByArticle.get(path[depth].article.pageId) ?? []) : [];
  // Never lead back to an article that was already passed.
  const doors = found.some((door) => path.some((stop) => stop.article.pageId === door.article.pageId)) ? [] : found;

  const handleCovered = () => {
    if (view === 'opening') {
      advanceFeed();
      setView('level');
    } else if (nextStop) {
      setPath([...path, nextStop]);
      setNextStop(null);
    }
  };

  const openDoor = (door: DigDoor) => {
    setNextStop(door);
    setIsFalling(true);
  };

  const goUp = () => {
    if (isFalling) return;
    if (view === 'level' && depth > 0) setView('trail');
    else router.back();
  };

  // The system back button does the same as the one on screen.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goUp();
      return true;
    });
    return () => subscription.remove();
  });

  return (
    <View style={{ flex: 1 }}>
      {view === 'level' ? <DigLevel path={path} doors={doors} onOpenDoor={openDoor} onSurface={goUp} /> : null}
      {view === 'trail' ? <DigTrail path={path} onLeave={goUp} /> : null}
      {isFalling ? (
        <DigFall
          depth={Math.max(1, nextStop ? depth + 1 : depth)}
          onCovered={handleCovered}
          onDone={() => setIsFalling(false)}
        />
      ) : null}
    </View>
  );
}
