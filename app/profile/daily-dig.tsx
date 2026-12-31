import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, Text, View } from 'react-native';

import { ToggleRow } from '@/components/profile/ToggleRow';
import { DAILY_DIG_TIMES, type DailyDigTime } from '@/constants/daily-dig';
import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics';
import { isDailyDigAllowed, sendSampleDailyDig, setDailyDigTime, turnOffDailyDig, turnOnDailyDig } from '@/lib/daily-dig';
import { t } from '@/lib/localization';
import { useDailyDigStore } from '@/lib/store/daily-dig-store';

const TIMES = Object.keys(DAILY_DIG_TIMES) as DailyDigTime[];

export default function DailyDig() {
  const router = useRouter();
  const isEnabled = useDailyDigStore((s) => s.isEnabled);
  const time = useDailyDigStore((s) => s.time);
  const [isAllowed, setIsAllowed] = useState(true);

  // Looked at again on the way back from the phone's settings.
  useEffect(() => {
    const check = () => isDailyDigAllowed().then(setIsAllowed);
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, []);

  const handleToggle = async () => {
    if (isEnabled) turnOffDailyDig();
    else setIsAllowed(await turnOnDailyDig());
    trackEvent('daily_dig_set', { state: isEnabled ? 'off' : 'on', place: 'settings' });
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{t('dailyDig.title')}</Text>

      <View style={styles.card}>
        <ToggleRow label={t('dailyDig.title')} body={t('dailyDig.body')} value={isEnabled} onToggle={handleToggle} />
      </View>

      {isEnabled && !isAllowed ? (
        <View style={[styles.card, styles.blocked]}>
          <Text style={styles.blockedText}>{t('dailyDig.blockedBody')}</Text>
          <Pressable onPress={() => Linking.openSettings()} style={styles.settingsButton}>
            <Text style={styles.settingsButtonText}>{t('dailyDig.openSettingsCta')}</Text>
          </Pressable>
        </View>
      ) : null}

      {isEnabled ? (
        <View style={styles.card} accessibilityRole="radiogroup" accessibilityLabel={t('dailyDig.timeTitle')}>
          {TIMES.map((option, i) => (
            <Pressable
              key={option}
              onPress={() => setDailyDigTime(option)}
              accessibilityRole="radio"
              accessibilityState={{ checked: option === time }}
              style={[styles.timeRow, i === TIMES.length - 1 && { borderBottomWidth: 0 }]}
            >
              <Text style={styles.timeText}>{t(`dailyDig.times.${option}`)}</Text>
              {option === time ? <Ionicons name="checkmark" size={18} color={colors.accentStrong} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      <Pressable onPress={() => router.back()} style={styles.doneButton}>
        <Text style={styles.doneButtonText}>{t('dailyDig.doneCta')}</Text>
      </Pressable>

      {__DEV__ ? (
        <Pressable onPress={sendSampleDailyDig} style={styles.settingsButton}>
          <Text style={styles.settingsButtonText}>{t('dailyDig.sampleCta')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = {
  screen: { flex: 1, backgroundColor: colors.appBackground, paddingTop: 64, paddingHorizontal: 24, gap: 18 },
  title: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  card: { borderRadius: 16, backgroundColor: colors.surface, overflow: 'hidden' as const },
  blocked: { padding: 16, gap: 12 },
  blockedText: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: colors.inkSecondary },
  settingsButton: { padding: 12, borderRadius: 14, backgroundColor: colors.neutralWash, alignItems: 'center' as const },
  settingsButtonText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.ink },
  timeRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    minHeight: 52,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutralWash,
  },
  timeText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.ink },
  doneButton: { padding: 16, borderRadius: 16, backgroundColor: colors.ink, alignItems: 'center' as const },
  doneButtonText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: '#fff' },
};
