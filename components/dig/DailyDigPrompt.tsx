import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics';
import { turnOffDailyDig, turnOnDailyDig } from '@/lib/daily-dig';
import { t } from '@/lib/localization';
import { useDailyDigStore } from '@/lib/store/daily-dig-store';

// Our own question before the system's, opened by askDailyDigSoon (lib/daily-dig.ts).
export function DailyDigPrompt() {
  const insets = useSafeAreaInsets();
  const isOpen = useDailyDigStore((s) => s.isPromptOpen);
  const [isAsking, setIsAsking] = useState(false);

  const close = () => useDailyDigStore.setState({ isPromptOpen: false });

  const handleYes = async () => {
    setIsAsking(true);
    const isAllowed = await turnOnDailyDig();
    // Said no to the system's question after all.
    if (!isAllowed) turnOffDailyDig();
    trackEvent('daily_dig_set', { state: isAllowed ? 'on' : 'off', place: 'prompt' });
    setIsAsking(false);
    close();
  };

  const handleNotNow = () => {
    if (isAsking) return;
    useDailyDigStore.setState({ isAsked: true });
    trackEvent('daily_dig_set', { state: 'declined', place: 'prompt' });
    close();
  };

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={handleNotNow}>
      {/* Not accessible themselves, or a screen reader takes the whole sheet for one button. */}
      <Pressable accessible={false} style={styles.backdrop} onPress={handleNotNow}>
        <Pressable
          accessible={false}
          style={[styles.sheet, { paddingBottom: styles.sheet.paddingBottom + insets.bottom }]}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{t('dailyDig.prompt.title')}</Text>
          <Text style={styles.body}>{t('dailyDig.prompt.body')}</Text>
          <Pressable
            onPress={handleYes}
            disabled={isAsking}
            accessibilityRole="button"
            style={[styles.button, { backgroundColor: colors.accentStrong }]}>
            <Text style={[styles.buttonText, { color: '#fff' }]}>{t('dailyDig.prompt.yesCta')}</Text>
          </Pressable>
          <Pressable
            onPress={handleNotNow}
            accessibilityRole="button"
            style={[styles.button, { backgroundColor: colors.neutralWash }]}>
            <Text style={styles.buttonText}>{t('dailyDig.prompt.notNowCta')}</Text>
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
    gap: 14,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center' as const },
  title: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink, textAlign: 'center' as const },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.inkMuted, textAlign: 'center' as const },
  button: { padding: 14, borderRadius: 14 },
  buttonText: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, color: colors.ink, textAlign: 'center' as const },
};
