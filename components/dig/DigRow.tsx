import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';

import { digColors, heptagon } from '@/constants/dig';
import { Ionicons } from '@/constants/icons';
import { fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

export interface DigOrigin {
  x: number;
  y: number;
}

interface DigRowProps {
  /** Gets the middle of the heptagon on screen, where the hole opens. */
  onPress: (origin: DigOrigin) => void;
}

// On a card with doors, right above its Wikipedia credit.
export function DigRow({ onPress }: DigRowProps) {
  const [icon, setIcon] = useState<View | null>(null);

  const press = () => {
    icon?.measureInWindow((x, y, width, height) => onPress({ x: x + width / 2, y: y + height / 2 }));
  };

  // A gesture rather than a Pressable: it wins from the card's own tap, which opens the article,
  // and still lets a swipe start here.
  const tap = Gesture.Tap().onEnd(() => runOnJS(press)());

  return (
    <GestureDetector gesture={tap}>
      <View
        style={styles.row}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${t('dig.cta')}. ${t('dig.ctaBody')}`}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={press}
      >
        <View ref={setIcon} style={styles.icon} collapsable={false}>
          <Svg width={44} height={44} viewBox="8 6 184 184">
            <Polygon points={heptagon(92)} fill="#b4552f" />
            <Polygon points={heptagon(76)} fill="#8c3c1e" />
            <Polygon points={heptagon(60)} fill="#3d1a10" />
          </Svg>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('dig.cta')}</Text>
          <Text style={styles.body}>{t('dig.ctaBody')}</Text>
        </View>
        <Ionicons name="arrow-down" size={20} color={digColors.rowText} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    marginTop: 8,
    paddingLeft: 10,
    paddingRight: 16,
    borderRadius: 16,
    backgroundColor: digColors.row,
  },
  icon: { width: 44, height: 44 },
  title: { fontFamily: fonts.sansBold, fontSize: 15, lineHeight: 20, color: digColors.rowTitle },
  body: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 17, color: digColors.rowText },
});
