import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BADGE_ICONS } from '@/constants/badge-icons';
import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { BADGE_DEFINITIONS } from '@/lib/badges';
import { t } from '@/lib/localization';
import { useBadgeCelebrationStore } from '@/lib/store/badge-celebration-store';
import { useDailyDigStore } from '@/lib/store/daily-dig-store';
import { useLevelUpStore } from '@/lib/store/level-up-store';

const SCREEN_CLOSE_MS = 500;

// D12 + D15 (gamification.md §4, §5): "a small bottom sheet after the action that earned it, never a
// blocking modal mid-swipe" — mounted once in app/_layout.tsx, driven entirely by the
// badge-celebration and level-up stores so it can pop up after a swipe, a quiz, or a
// shared-quiz play without any of those screens knowing about each other.
//
// One sheet for both on purpose: 100 XP earns Rising Scholar and level 2 in the same call,
// and two separate Modals opened on top of each other.
export function CelebrationSheet() {
  const insets = useSafeAreaInsets();
  // Digging counts as a like, which can earn a badge. The sheet waits until the user is back up.
  // The path changes before the dig screen is really gone, and iOS can't open a sheet until it is: the
  // sheet would stay invisible and block every touch. So the path has to be left for a moment.
  const pathname = usePathname();
  const [settledPath, setSettledPath] = useState(pathname);
  useEffect(() => {
    const timer = setTimeout(() => setSettledPath(pathname), SCREEN_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [pathname]);
  const isDigging = [pathname, settledPath].some((path) => path.startsWith('/dig/'));
  // Never on top of the question about the daily notification.
  const isAsking = useDailyDigStore((s) => s.isPromptOpen);
  const pendingBadgeIds = useBadgeCelebrationStore((s) => s.pendingBadgeIds);
  const dismissBadges = useBadgeCelebrationStore((s) => s.dismiss);
  const newLevel = useLevelUpStore((s) => s.newLevel);
  const dismissLevelUp = useLevelUpStore((s) => s.dismiss);

  const badges = pendingBadgeIds
    .map((id) => BADGE_DEFINITIONS.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => b != null);

  const dismiss = () => {
    dismissBadges();
    dismissLevelUp();
  };

  return (
    <Modal visible={!isDigging && !isAsking && (badges.length > 0 || newLevel != null)} transparent animationType="slide" onRequestClose={dismiss}>
      <Pressable style={styles.backdrop} onPress={dismiss}>
        {/* On 3-button Android navigation the system bar isn't part of the OS-reserved
            layout space RN sees by default, so without this the "Nice" button rendered
            behind it, unreachable. */}
        <Pressable
          style={[styles.sheet, { paddingBottom: styles.sheet.paddingBottom + insets.bottom }]}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          {newLevel != null ? (
            <View style={styles.levelSection}>
              <View style={styles.levelIconCircle}>
                <Ionicons name="trending-up" size={28} color={colors.ink} />
              </View>
              <Text style={styles.title}>{t('profile.levelUp.title')}</Text>
              <Text style={styles.body}>{t('profile.levelUp.body', { level: newLevel })}</Text>
            </View>
          ) : null}

          {badges.length > 0 ? (
            <View style={{ gap: 10 }}>
              <Text style={styles.title}>{t('profile.badgeEarned.title')}</Text>
              {badges.map((badge) => (
                <View key={badge.id} style={styles.row}>
                  <View style={styles.iconCircle}>
                    {BADGE_ICONS[badge.id] ? (
                      <Image source={BADGE_ICONS[badge.id]} style={styles.icon} resizeMode="contain" />
                    ) : (
                      <Ionicons name="ribbon-outline" size={22} color={colors.ink} />
                    )}
                  </View>
                  <Text style={styles.label}>{t(badge.labelKey)}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <Pressable onPress={dismiss} style={styles.button}>
            <Text style={styles.buttonText}>{t('profile.celebrationCta')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = {
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' as const },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 40,
    gap: 16,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center' as const },
  title: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink, textAlign: 'center' as const },
  levelSection: { alignItems: 'center' as const, gap: 12 },
  levelIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.badgeEarnedBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  body: { fontFamily: fonts.sans, fontSize: 14, color: colors.inkMuted, textAlign: 'center' as const },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: colors.badgeEarnedBg,
    borderRadius: 14,
    padding: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  icon: { width: 26, height: 26 },
  label: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink },
  button: { padding: 14, borderRadius: 14, backgroundColor: colors.ink, alignItems: 'center' as const },
  buttonText: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, color: '#fff' },
};
