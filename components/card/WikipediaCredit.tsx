import { Linking, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { WIKIPEDIA_LICENSE_NAME, WIKIPEDIA_LICENSE_URL } from '@/constants/wikipedia-license';
import { t } from '@/lib/localization';

interface WikipediaCreditProps {
  sourceUrl: string;
}

export function WikipediaCredit({ sourceUrl }: WikipediaCreditProps) {
  const link = { fontFamily: fonts.sansSemiBold, color: colors.accent };
  return (
    <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, lineHeight: 18, color: colors.inkFaint }}>
      <Text style={link} accessibilityRole="link" onPress={() => Linking.openURL(sourceUrl)}>
        {t('feed.card.attributionCta')} ↗
      </Text>
      {' · '}
      <Text style={link} accessibilityRole="link" onPress={() => Linking.openURL(WIKIPEDIA_LICENSE_URL)}>
        {WIKIPEDIA_LICENSE_NAME}
      </Text>
    </Text>
  );
}
