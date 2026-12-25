import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { DIG_PALETTES } from '@/constants/dig';
import { fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

const BACKGROUND = DIG_PALETTES[2].layers[4];

// Points at the Dig button below it, from the space SwipeControls keeps free. Shown once, on the first card with doors.
export function DigBalloon() {
  return (
    <Animated.View entering={FadeInUp.duration(300)} style={styles.position} pointerEvents="none">
      <View style={styles.balloon}>
        <Text style={styles.text}>{t('dig.balloon')}</Text>
      </View>
      <View style={styles.tip} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  position: { position: 'absolute', left: 0, right: 0, bottom: 97, alignItems: 'center' },
  balloon: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: BACKGROUND },
  text: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: '#fff' },
  tip: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: BACKGROUND,
  },
});
