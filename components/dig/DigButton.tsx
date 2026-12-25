import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { heptagon } from '@/constants/dig';
import { fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

interface DigButtonProps {
  onPress: () => void;
  disabled?: boolean;
}

export function DigButton({ onPress, disabled }: DigButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={t('dig.ctaLabel')}
      style={{ width: 86, height: 80, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg style={StyleSheet.absoluteFill} viewBox="8 6 184 180">
        <Polygon points={heptagon(92)} fill="#b4552f" />
        <Polygon points={heptagon(76)} fill="#8c3c1e" />
        <Polygon points={heptagon(60)} fill="#3d1a10" />
      </Svg>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: '#fff' }}>{t('dig.cta')}</Text>
    </Pressable>
  );
}
