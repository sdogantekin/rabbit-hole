import { Pressable, StyleSheet, View } from 'react-native';

import { Ionicons } from '@/constants/icons';
import { colors } from '@/constants/theme';
import { t } from '@/lib/localization';

interface SwipeControlsProps {
  onSkip: () => void;
  onLike: () => void;
  disabled?: boolean;
}

// Accessible, tap-target alternative to the swipe gesture (requirements.md §7). Wired by
// the feed screen to the exact same handler the gesture uses — one code path either way.
export function SwipeControls({ onSkip, onLike, disabled }: SwipeControlsProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, paddingVertical: 16 }}>
      <Pressable
        onPress={onSkip}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t('feed.controls.skipLabel')}
        style={[styles.button, { borderColor: colors.negativeBorder }]}
      >
        <Ionicons name="close" size={26} color={colors.negative} />
      </Pressable>
      <Pressable
        onPress={onLike}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t('feed.controls.likeLabel')}
        style={[styles.button, { borderColor: colors.accent }]}
      >
        <Ionicons name="heart" size={26} color={colors.accent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
