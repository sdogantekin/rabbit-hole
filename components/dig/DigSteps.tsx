import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { DigStop } from '@/components/dig/DigJourney';
import { DIG_MAX_DEPTH, DIG_PALETTES } from '@/constants/dig';
import { t } from '@/lib/localization';

interface DigStepsProps {
  path: DigStop[];
  color: string;
}

// The way so far as small round pictures, the current article largest, then a ring per step left.
export function DigSteps({ path, color }: DigStepsProps) {
  const depth = path.length - 1;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('dig.stepLabel', { step: depth, total: DIG_MAX_DEPTH })}
    >
      {Array.from({ length: DIG_MAX_DEPTH + 1 }, (_, step) => {
        const stop = path[step];
        if (!stop) return <View key={step} style={[styles.ring, { borderColor: color }]} />;
        const isCurrent = step === depth;
        const size = isCurrent ? 42 : 28;
        return (
          <Image
            // A new view per size: on Android the picture went blank when its view shrank.
            key={`${step}-${size}`}
            source={{ uri: stop.article.thumbnailUrl ?? undefined }}
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: isCurrent ? 2.5 : 1,
              borderColor: color,
              backgroundColor: DIG_PALETTES[step].layers[2],
            }}
            contentFit="cover"
            // Pictures are mostly taller than wide; from the top, a portrait keeps its face.
            contentPosition="top"
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ring: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, opacity: 0.5 },
});
