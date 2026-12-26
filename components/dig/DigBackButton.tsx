import { Pressable } from 'react-native';

import { Ionicons } from '@/constants/icons';
import { t } from '@/lib/localization';

interface DigBackButtonProps {
  color: string;
  onPress: () => void;
}

export function DigBackButton({ color, onPress }: DigBackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('dig.backCta')}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name="arrow-back" size={26} color={color} />
    </Pressable>
  );
}
