import { useEffect, useEffectEvent } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';

import type { DigOrigin } from '@/components/dig/DigRow';
import { RabbitIcon } from '@/components/dig/RabbitIcon';
import { DIG_PALETTES, heptagon } from '@/constants/dig';

const DURATION_MS = 950;
// By now the hole fills the screen, so what is behind it can change unseen.
const COVERED_AT_MS = 620;
const RADII = [95, 76, 58, 40];
const holeEasing = Easing.bezierFn(0.55, 0, 0.6, 1);

interface DigFallProps {
  /** Depth the user falls to; sets the colours. */
  depth: number;
  /** Where the hole starts; it moves to the middle as it grows. */
  origin?: DigOrigin;
  onCovered: () => void;
  onDone: () => void;
}

// A hole opens over the screen and the rabbit drops into it. Skipped with reduced motion.
export function DigFall({ depth, origin, onCovered, onDone }: DigFallProps) {
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const offsetX = origin ? origin.x - width / 2 : 0;
  const offsetY = origin ? origin.y - height / 2 : 0;
  const progress = useSharedValue(0);
  const covered = useEffectEvent(onCovered);
  const done = useEffectEvent(onDone);

  useEffect(() => {
    if (!reducedMotion) progress.value = withTiming(1, { duration: DURATION_MS, easing: Easing.linear });
    const coveredTimer = setTimeout(() => covered(), reducedMotion ? 0 : COVERED_AT_MS);
    const doneTimer = setTimeout(() => done(), reducedMotion ? 0 : DURATION_MS);
    return () => {
      clearTimeout(coveredTimer);
      clearTimeout(doneTimer);
    };
  }, [progress, reducedMotion]);

  const holeStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opening = holeEasing(Math.min(1, p / 0.72));
    const leaving = holeEasing(Math.max(0, (p - 0.72) / 0.28));
    return {
      opacity: 1 - leaving,
      transform: [
        { translateX: offsetX * (1 - opening) },
        { translateY: offsetY * (1 - opening) },
        { scale: opening * 3.2 + leaving * 1.4 },
        { rotate: `${(opening - 1) * 25}deg` },
      ],
    };
  });
  const rabbitStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const falling = Math.min(1, p / 0.75) ** 2;
    const vanishing = Math.max(0, (p - 0.75) / 0.25) ** 2;
    return {
      opacity: 1 - vanishing,
      transform: [
        { translateY: interpolate(falling, [0, 1], [-330, 20]) + vanishing * 30 },
        { rotate: `${interpolate(falling, [0, 1], [20, 70]) + vanishing * 20}deg` },
        { scale: interpolate(falling, [0, 1], [1.15, 0.45]) - vanishing * 0.35 },
      ],
    };
  });

  const { layers, background } = DIG_PALETTES[depth];
  const fills = [layers[1], layers[2], layers[3], background];

  return (
    <View style={[StyleSheet.absoluteFill, styles.center]} accessible={false}>
      {reducedMotion ? null : (
        <>
          <Animated.View style={[styles.hole, holeStyle]}>
            <Svg width="100%" height="100%" viewBox="0 0 200 200">
              {RADII.map((radius, i) => (
                <Polygon key={radius} points={heptagon(radius, i * 0.05)} fill={fills[i]} stroke="#000000" strokeOpacity={0.15} />
              ))}
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.rabbit, rabbitStyle]}>
            <RabbitIcon size={92} />
          </Animated.View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  hole: { position: 'absolute', width: '150%', aspectRatio: 1 },
  rabbit: { position: 'absolute' },
});
