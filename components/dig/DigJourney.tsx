import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { DigFall } from '@/components/dig/DigFall';
import { DigLevel } from '@/components/dig/DigLevel';
import type { DigOrigin } from '@/components/dig/DigRow';
import { DigTrail } from '@/components/dig/DigTrail';
import { DIG_MAX_DEPTH } from '@/constants/dig';
import type { DigArticle, DigDoor, DigDoors } from '@/lib/supabase/queries/dig';

export interface DigStop {
  article: DigArticle;
  /** Why the previous article led here; missing on the first stop. */
  hook?: string;
}

interface DigJourneyProps {
  start: DigArticle;
  /** Missing while they load. They are loaded ahead, so that is rare. */
  doorsByArticle?: DigDoors;
  /** Set when loading them failed. */
  onRetryDoors?: () => void;
  /** The start card was liked on the way in. */
  isLiked: boolean;
  /** The hole covers what was on screen before. */
  onEntered?: () => void;
  onLeave: () => void;
  /** Where the first hole opens; the middle of the screen when left out. */
  origin?: DigOrigin;
}

export function DigJourney({ start, doorsByArticle, onRetryDoors, isLiked, onEntered, onLeave, origin }: DigJourneyProps) {
  const [path, setPath] = useState<DigStop[]>([{ article: start }]);
  // "opening": the hole is still growing over the feed, which shows through.
  const [view, setView] = useState<'opening' | 'level' | 'trail'>('opening');
  const [nextStop, setNextStop] = useState<DigStop | null>(null);
  const [isFalling, setIsFalling] = useState(true);
  const [startAtDoors, setStartAtDoors] = useState(false);

  const depth = path.length - 1;
  const found = depth < DIG_MAX_DEPTH ? (doorsByArticle?.get(path[depth].article.pageId) ?? []) : [];
  // Never lead back to an article that was already passed.
  const doors = found.some((door) => path.some((stop) => stop.article.pageId === door.article.pageId)) ? [] : found;

  const handleCovered = () => {
    if (view === 'opening') {
      onEntered?.();
      setView('level');
    } else if (nextStop) {
      setPath([...path, nextStop]);
      setNextStop(null);
      setStartAtDoors(false);
    }
  };

  const openDoor = (door: DigDoor) => {
    setNextStop(door);
    setIsFalling(true);
  };

  // One page back: from an article to the one before it, from the first doors and the trail to the
  // feed. The like and the feed's next card were settled on the way in.
  const goBack = () => {
    if (isFalling) return;
    if (view === 'level' && depth > 0) setPath(path.slice(0, -1));
    else onLeave();
    setStartAtDoors(false);
  };

  const tryAnotherDoor = () => {
    goBack();
    setStartAtDoors(true);
  };

  // The system back button does the same as the one on screen.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  });

  return (
    <View style={{ flex: 1 }}>
      {view === 'level' ? (
        <DigLevel
          path={path}
          isLiked={isLiked}
          doors={doorsByArticle ? doors : undefined}
          onRetryDoors={onRetryDoors}
          onOpenDoor={openDoor}
          startAtDoors={startAtDoors}
          onBack={goBack}
          onTryAnotherDoor={tryAnotherDoor}
          onSeeTrail={() => setView('trail')}
        />
      ) : null}
      {view === 'trail' ? <DigTrail path={path} onLeave={goBack} /> : null}
      {isFalling ? (
        <DigFall
          origin={depth === 0 && !nextStop ? origin : undefined}
          depth={Math.max(1, nextStop ? depth + 1 : depth)}
          onCovered={handleCovered}
          onDone={() => setIsFalling(false)}
        />
      ) : null}
    </View>
  );
}
