import { Linking, Text } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { WIKIPEDIA_LICENSE_NAME, WIKIPEDIA_LICENSE_URL } from '@/constants/wikipedia-license';
import { t } from '@/lib/localization';

interface WikipediaCreditProps {
  sourceUrl: string;
  /** Text colour on a dark background. Without it, the colours of the feed card. */
  color?: string;
}

export function WikipediaCredit({ sourceUrl, color }: WikipediaCreditProps) {
  const link = { fontFamily: fonts.sansSemiBold, color: color ?? colors.accent };
  return (
    <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, lineHeight: 18, color: color ?? colors.inkFaint }}>
      {t('feed.card.attributionCta')}{'  '}
      <Text style={link} accessibilityRole="link" onPress={() => Linking.openURL(sourceUrl)}>
        Wikipedia ↗
      </Text>
      {' · '}
      <Text style={link} accessibilityRole="link" onPress={() => Linking.openURL(WIKIPEDIA_LICENSE_URL)}>
        {WIKIPEDIA_LICENSE_NAME}
      </Text>
    </Text>
  );
}
