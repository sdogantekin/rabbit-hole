import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

// First-use help: which way is which, at the sides of the card's picture. Fills its parent.
export function SwipeHint() {
  return (
    <View style={styles.row}>
      <View style={styles.label}>
        <Text style={[styles.text, { color: colors.negative }]}>← {t('feed.hint.pass')}</Text>
      </View>
      <View style={styles.label}>
        <Text style={[styles.text, { color: colors.accentStrong }]}>{t('feed.hint.like')} →</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 },
  label: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 100,
    backgroundColor: colors.appBackground,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  text: { fontFamily: fonts.sansBold, fontSize: 13 },
});
