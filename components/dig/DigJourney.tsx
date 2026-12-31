import { useEffect, useEffectEvent, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { DigFall } from '@/components/dig/DigFall';
import { DigLevel } from '@/components/dig/DigLevel';
import type { DigOrigin } from '@/components/dig/DigRow';
import { DigTrail } from '@/components/dig/DigTrail';
import { DIG_MAX_DEPTH } from '@/constants/dig';
import { trackEvent } from '@/lib/analytics';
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
  /** Where the friend who shared the link ended up. */
  friendEndId?: number;
  /** Set when loading them failed. */
  onRetryDoors?: () => void;
  /** How the user got here, for analytics. */
  source: 'row' | 'pull' | 'link' | 'daily';
  /** The start card was liked on the way in. */
  isLiked: boolean;
  /** The hole covers what was on screen before. */
  onEntered?: () => void;
  /** Gets the deepest step reached. */
  onLeave: (deepest: number) => void;
  /** Where the first hole opens; the middle of the screen when left out. */
  origin?: DigOrigin;
}

export function DigJourney({
  start,
  doorsByArticle,
  friendEndId,
  onRetryDoors,
  source,
  isLiked,
  onEntered,
  onLeave,
  origin,
}: DigJourneyProps) {
  const [path, setPath] = useState<DigStop[]>([{ article: start }]);
  // "opening": the hole is still growing over the feed, which shows through.
  const [view, setView] = useState<'opening' | 'level' | 'trail'>('opening');
  const [nextStop, setNextStop] = useState<DigStop | null>(null);
  const [isFalling, setIsFalling] = useState(true);
  const [startAtDoors, setStartAtDoors] = useState(false);
  const [deepest, setDeepest] = useState(0);
  // How this dig ended, for analytics. "back" until the trail opens.
  const [endReason, setEndReason] = useState<'bottom' | 'dead_end' | 'finish' | 'back'>('back');
  const [isShared, setIsShared] = useState(false);

  const depth = path.length - 1;
  const found = depth < DIG_MAX_DEPTH ? (doorsByArticle?.get(path[depth].article.pageId) ?? []) : [];
  // Never lead back to an article that was already passed.
  const doors = found.some((door) => path.some((stop) => stop.article.pageId === door.article.pageId)) ? [] : found;

  // Only an article that this card leads to counts; anything else in the link is ignored.
  const friendEnd = [...(doorsByArticle?.values() ?? [])].flat().find((door) => door.article.pageId === friendEndId)?.article;

  const reportOpened = useEffectEvent(() => trackEvent('dig_opened', { source }));
  const reportFinished = useEffectEvent(() =>
    trackEvent('dig_finished', { depth: deepest, reason: endReason, shared: isShared }),
  );
  // On unmount, so every way out counts, and counts once.
  useEffect(() => {
    reportOpened();
    return () => reportFinished();
  }, []);

  const handleCovered = () => {
    if (view === 'opening') {
      onEntered?.();
      setView('level');
    } else if (nextStop) {
      setPath([...path, nextStop]);
      setDeepest(Math.max(deepest, depth + 1));
      setNextStop(null);
      setStartAtDoors(false);
    }
  };

  const openDoor = (door: DigDoor) => {
    // A second tap while the first door is opening.
    if (nextStop) return;
    trackEvent('dig_door_opened', { depth: depth + 1, position: doors.indexOf(door) + 1 });
    setNextStop(door);
    setIsFalling(true);
  };

  // One page back: from an article to the one before it, from the first doors and the trail to the
  // feed. The like and the feed's next card were settled on the way in.
  const goBack = () => {
    if (isFalling) return;
    if (view === 'level' && depth > 0) setPath(path.slice(0, -1));
    else onLeave(deepest);
    setStartAtDoors(false);
  };

  const seeTrail = () => {
    setEndReason(depth === DIG_MAX_DEPTH ? 'bottom' : doorsByArticle && doors.length === 0 ? 'dead_end' : 'finish');
    setView('trail');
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
          friendEnd={friendEnd}
          onRetryDoors={onRetryDoors}
          onOpenDoor={openDoor}
          startAtDoors={startAtDoors}
          onBack={goBack}
          onTryAnotherDoor={tryAnotherDoor}
          onSeeTrail={seeTrail}
        />
      ) : null}
      {view === 'trail' ? (
        <DigTrail path={path} friendEnd={friendEnd} onLeave={goBack} onShared={() => setIsShared(true)} />
      ) : null}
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
