import { Pressable, View } from 'react-native';

import { DigButton } from '@/components/dig/DigButton';
import { DIG_ENABLED } from '@/constants/dig';
import { Ionicons } from '@/constants/icons';
import { colors } from '@/constants/theme';
import { t } from '@/lib/localization';

interface SwipeControlsProps {
  onSkip: () => void;
  onLike: () => void;
  /** Left out when the card has no doors; the button is then not shown. */
  onDig?: () => void;
  disabled?: boolean;
}

// Accessible, tap-target alternative to the swipe gesture (requirements.md §7). Wired by
// the feed screen to the exact same handler the gesture uses — one code path either way.
export function SwipeControls({ onSkip, onLike, onDig, disabled }: SwipeControlsProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 28,
        paddingTop: 16,
        paddingBottom: 16,
        // Fits the Dig button, so the deck keeps its height between cards with and without one.
        minHeight: DIG_ENABLED ? 112 : undefined,
      }}
    >
      <Pressable
        onPress={onSkip}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t('feed.controls.skipLabel')}
        style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          borderWidth: 1.5,
          borderColor: colors.negativeBorder,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="close" size={24} color={colors.negative} />
      </Pressable>
      {onDig ? <DigButton onPress={onDig} disabled={disabled} /> : null}
      <Pressable
        onPress={onLike}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t('feed.controls.likeLabel')}
        style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.accent,
          shadowOpacity: 0.35,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <Ionicons name="heart" size={26} color="#ffffff" />
      </Pressable>
    </View>
  );
}
