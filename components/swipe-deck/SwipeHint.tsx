import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

interface SwipeHintProps {
  canDig: boolean;
}

// First-use help over the top card, solid, so the card's text doesn't show through.
export function SwipeHint({ canDig }: SwipeHintProps) {
  const rows = [
    { arrow: '←', label: t('feed.hint.pass') },
    { arrow: '→', label: t('feed.hint.like') },
    ...(canDig ? [{ arrow: '↓', label: t('dig.hint') }] : []),
  ];

  return (
    <View style={styles.overlay}>
      <View style={{ gap: 26 }}>
        {rows.map(({ arrow, label }) => (
          <View key={arrow} style={styles.row}>
            <Text style={styles.arrow}>{arrow}</Text>
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    paddingHorizontal: 30,
    borderRadius: 24,
    justifyContent: 'center',
    backgroundColor: '#120e0b',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  arrow: { width: 34, textAlign: 'center', fontFamily: fonts.sansBold, fontSize: 30, lineHeight: 36, color: '#fff' },
  label: { flexShrink: 1, fontFamily: fonts.sansSemiBold, fontSize: 19, lineHeight: 26, color: '#fff' },
});
