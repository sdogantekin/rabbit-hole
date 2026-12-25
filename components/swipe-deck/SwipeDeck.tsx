import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { ArticleCard } from '@/components/card/ArticleCard';
import { ArticleCardPeek } from '@/components/card/ArticleCardPeek';
import { DIG_PALETTES } from '@/constants/dig';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import type { FeedCard } from '@/lib/supabase/queries/feed';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;
const VELOCITY_THRESHOLD = 800;
// Far enough that the rotated card is fully off-screen.
const OFF_SCREEN_X = SCREEN_WIDTH * 1.15;
// Smaller than a typical tinder-clone default — design.md §8 asks for "calm curiosity,"
// not the more dramatic rotation of apps built for compulsive swiping.
const MAX_ROTATION_DEG = 8;
// How far down a card must be pulled to dig.
const DIG_THRESHOLD = 95;
const VISIBLE_STACK_SIZE = 3;

type SwipeDirection = 'like' | 'skip';

export interface SwipeDeckHandle {
  // Drives the same fling-away animation as the swipe gesture, for the on-screen Like/Skip
  // buttons (requirements.md §7/§9's tap-target alternative) — a no-op if the deck is empty.
  swipeTop: (direction: SwipeDirection) => void;
  /** Same as pulling the top card down, for the on-screen Dig button. */
  digTop: () => void;
}

interface SwipeDeckProps {
  cards: FeedCard[];
  onSwipe: (card: FeedCard, direction: SwipeDirection) => void;
  onTapCard: (card: FeedCard) => void;
  showHint: boolean;
  onInteract: () => void;
  canDig: (card: FeedCard) => boolean;
  onDig: (card: FeedCard) => void;
}

// Fully controlled: takes the current windowed batch of cards and reports swipes/taps up.
// Knows nothing about Supabase or TanStack Query — that stays in the screen that uses it.
export const SwipeDeck = forwardRef<SwipeDeckHandle, SwipeDeckProps>(function SwipeDeck(
  { cards, onSwipe, onTapCard, showHint, onInteract, canDig, onDig },
  ref,
) {
  const visibleCards = cards.slice(0, VISIBLE_STACK_SIZE);
  const topCardRef = useRef<DeckCardHandle>(null);

  useImperativeHandle(ref, () => ({
    swipeTop: (direction) => topCardRef.current?.swipeAway(direction),
    digTop: () => topCardRef.current?.dig(),
  }));

  return (
    <View style={{ flex: 1 }}>
      {visibleCards
        .map((card, stackIndex) =>
          stackIndex === 0 ? (
            <DeckCard
              key={`${card.lang}:${card.pageId}`}
              ref={topCardRef}
              card={card}
              onSwipe={onSwipe}
              onTapCard={onTapCard}
              showHint={showHint}
              onInteract={onInteract}
              canDig={canDig(card)}
              onDig={onDig}
            />
          ) : (
            <Animated.View
              key={`${card.lang}:${card.pageId}`}
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [{ scale: 1 - stackIndex * 0.04 }, { translateY: stackIndex * 8 }],
                  opacity: stackIndex === 1 ? 0.85 : 0.6,
                },
              ]}
            >
              <ArticleCardPeek card={card} />
            </Animated.View>
          ),
        )
        // Rendered last = painted on top in RN's default stacking, so the intended top
        // card (stackIndex 0) must come last in render order.
        .reverse()}
    </View>
  );
});

interface DeckCardHandle {
  swipeAway: (direction: SwipeDirection) => void;
  dig: () => void;
}

interface DeckCardProps {
  card: FeedCard;
  onSwipe: (card: FeedCard, direction: SwipeDirection) => void;
  onTapCard: (card: FeedCard) => void;
  showHint: boolean;
  onInteract: () => void;
  canDig: boolean;
  onDig: (card: FeedCard) => void;
}

const DeckCard = forwardRef<DeckCardHandle, DeckCardProps>(function DeckCard(
  { card, onSwipe, onTapCard, showHint, onInteract, canDig, onDig },
  ref,
) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  // How far the card is pulled straight down, 0 during a sideways swipe.
  const digPull = useSharedValue(0);
  // Set once the card is flying away. It then ignores touches, so the next swipe can't catch it
  // and pull it back.
  const isLeaving = useSharedValue(false);

  const commitSwipe = useCallback(
    (direction: SwipeDirection) => onSwipe(card, direction),
    [card, onSwipe],
  );
  const commitTap = useCallback(() => onTapCard(card), [card, onTapCard]);

  // Shared by the swipe gesture and the on-screen Like/Skip buttons (via the imperative
  // handle below) — same fling-then-report behavior regardless of how the swipe started.
  const swipeAway = useCallback(
    (direction: SwipeDirection) => {
      if (isLeaving.value) return;
      isLeaving.value = true;
      translateX.value = withSpring(direction === 'like' ? SCREEN_WIDTH * 1.5 : -SCREEN_WIDTH * 1.5);
    },
    [isLeaving, translateX],
  );

  // The card stays where it was let go: the hole opens over it.
  const dig = useCallback(() => {
    if (isLeaving.value) return;
    isLeaving.value = true;
    onDig(card);
  }, [isLeaving, onDig, card]);

  // Reports the swipe as soon as the card is off-screen. Reporting it earlier would advance the
  // feed store's index and make the card vanish instead of animating away; waiting for the
  // spring to settle would block the next card for most of a second.
  useAnimatedReaction(
    () => isLeaving.value && Math.abs(translateX.value) >= OFF_SCREEN_X,
    (isGone, wasGone) => {
      if (isGone && !wasGone) runOnJS(commitSwipe)(translateX.value > 0 ? 'like' : 'skip');
    },
  );

  useImperativeHandle(ref, () => ({ swipeAway, dig }), [swipeAway, dig]);

  const panGesture = Gesture.Pan()
    .onBegin(() => runOnJS(onInteract)())
    .onUpdate((event) => {
      if (isLeaving.value) return;
      const isDigPull = canDig && event.translationY > Math.abs(event.translationX);
      digPull.value = isDigPull ? event.translationY : 0;
      translateX.value = isDigPull ? 0 : event.translationX;
      translateY.value = isDigPull ? event.translationY * 0.8 : event.translationY;
    })
    .onEnd((event) => {
      if (isLeaving.value) return;
      if (digPull.value > DIG_THRESHOLD) {
        runOnJS(dig)();
        return;
      }
      const committedRight = event.translationX > SWIPE_THRESHOLD || event.velocityX > VELOCITY_THRESHOLD;
      const committedLeft = event.translationX < -SWIPE_THRESHOLD || event.velocityX < -VELOCITY_THRESHOLD;

      if (committedRight || committedLeft) {
        runOnJS(swipeAway)(committedRight ? 'like' : 'skip');
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        digPull.value = withSpring(0);
      }
    });

  const tapGesture = Gesture.Tap().onEnd(() => runOnJS(commitTap)());

  // Tap naturally fails once the pan gesture's movement exceeds its own threshold, so the
  // two coexist without fighting each other.
  const gesture = Gesture.Exclusive(panGesture, tapGesture);

  const cardAnimatedStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
      [-MAX_ROTATION_DEG, 0, MAX_ROTATION_DEG],
      Extrapolation.CLAMP,
    );
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
        { scale: interpolate(digPull.value, [0, 252], [1, 0.72], Extrapolation.CLAMP) },
      ],
    };
  });

  const likeStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, 90], [0, 1], Extrapolation.CLAMP),
  }));
  const skipStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-90, 0], [1, 0], Extrapolation.CLAMP),
  }));
  const digLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(digPull.value, [0, 90], [0, 1], Extrapolation.CLAMP),
  }));
  const hintOpacityStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(translateX.value), [0, 20], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[StyleSheet.absoluteFill, cardAnimatedStyle]}>
        <ArticleCard card={card} />
        <Animated.View style={[styles.stamp, styles.likeStamp, likeStampStyle]}>
          <Text style={[styles.stampText, { color: colors.accentStrong, borderColor: colors.accentStrong }]}>
            {t('feed.stamps.like')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.skipStamp, skipStampStyle]}>
          <Text style={[styles.stampText, { color: colors.negative, borderColor: colors.negativeBorder }]}>
            {t('feed.stamps.skip')}
          </Text>
        </Animated.View>
        {canDig ? (
          <Animated.View style={[styles.digLabel, digLabelStyle]} pointerEvents="none">
            <Text style={styles.digLabelText}>{t('dig.letGo')}</Text>
          </Animated.View>
        ) : null}
        {showHint ? (
          <Animated.View style={[StyleSheet.absoluteFill, styles.hintOverlay, hintOpacityStyle]} pointerEvents="none">
            <View style={{ flexDirection: 'row', gap: 34 }}>
              <View style={{ alignItems: 'center', gap: 8 }}>
                <Text style={styles.hintArrow}>←</Text>
                <Text style={styles.hintLabel}>{t('feed.stamps.skip')}</Text>
              </View>
              <View style={{ alignItems: 'center', gap: 8 }}>
                <Text style={styles.hintArrow}>→</Text>
                <Text style={styles.hintLabel}>{t('feed.stamps.like')}</Text>
              </View>
            </View>
            <Text style={styles.hintBody}>{t('feed.hint.body')}</Text>
          </Animated.View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  stamp: {
    position: 'absolute',
    top: 20,
  },
  likeStamp: { left: 18, transform: [{ rotate: '-14deg' }] },
  skipStamp: { right: 18, transform: [{ rotate: '14deg' }] },
  stampText: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    letterSpacing: 0.5,
    borderWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    // A border alone read as too faint against a busy photo/illustration behind it — a
    // solid fill (rather than the card's own background, which varies per card) guarantees
    // contrast regardless of what's underneath.
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  digLabel: {
    position: 'absolute',
    top: '53%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 99,
    backgroundColor: DIG_PALETTES[2].layers[4],
  },
  digLabelText: { fontFamily: fonts.sansBold, fontSize: 15, color: '#fff' },
  hintOverlay: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  hintArrow: { fontSize: 26, color: '#fff', fontFamily: fonts.sansBold },
  hintLabel: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 0.5, color: '#fff' },
  hintBody: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    paddingHorizontal: 36,
    lineHeight: 18,
  },
});
