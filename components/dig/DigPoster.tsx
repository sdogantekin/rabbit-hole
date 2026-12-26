import { Linking, StyleSheet, Text, View } from 'react-native';

import { ArticleWindow } from '@/components/dig/ArticleWindow';
import type { DigStop } from '@/components/dig/DigJourney';
import { RabbitIcon } from '@/components/dig/RabbitIcon';
import { digColors } from '@/constants/dig';
import { fonts } from '@/constants/theme';
import { WIKIPEDIA_LICENSE_NAME, WIKIPEDIA_LICENSE_URL } from '@/constants/wikipedia-license';
import { t } from '@/lib/localization';
import type { DigArticle } from '@/lib/supabase/queries/dig';

const STEP_KEYS = ['one', 'two', 'three'];

interface DigPosterProps {
  path: DigStop[];
  /** Only for the shared picture: credits for the photos and the rabbit, after the Wikipedia one. */
  extraCredits?: string;
  /** Only for the shared picture: true draws an empty frame. */
  hidesPicture?: (article: DigArticle) => boolean;
  onPictureSettled?: (article: DigArticle, isLoaded: boolean) => void;
}

// What the user passed on the way down. Shown on the trail page and shared as a picture.
export function DigPoster({ path, extraCredits, hidesPicture, onPictureSettled }: DigPosterProps) {
  const steps = path.length - 1;

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>
          {t('dig.trailTitle', { from: path[0].article.title, to: path[steps].article.title })}
        </Text>
        <Text style={styles.steps}>{t(`dig.trailSteps.${STEP_KEYS[steps - 1]}`)}</Text>
        <View style={styles.rabbit}>
          <RabbitIcon size={112} />
        </View>
      </View>
      {path.map(({ article, hook }, depth) => (
        <View key={article.pageId} style={[styles.stop, { backgroundColor: digColors.trailStops[depth] }]}>
          <ArticleWindow
            uri={hidesPicture?.(article) ? null : article.thumbnailUrl}
            depth={depth}
            size={56}
            style={styles.picture}
            onSettled={(isLoaded) => onPictureSettled?.(article, isLoaded)}
          />
          <View style={{ flex: 1 }}>
            <Text
              style={styles.stopTitle}
              accessibilityRole="link"
              onPress={() => Linking.openURL(article.sourceUrl)}
            >
              {article.title}
            </Text>
            {hook ? <Text style={styles.stopHook}>{hook}</Text> : null}
          </View>
        </View>
      ))}
      <View style={styles.footer}>
        <Text style={styles.credit} onPress={() => Linking.openURL(WIKIPEDIA_LICENSE_URL)}>
          {t('feed.card.attributionCta')} · {WIKIPEDIA_LICENSE_NAME}
          {extraCredits ? `. ${extraCredits}` : null}
        </Text>
        <Text style={{ fontFamily: fonts.serif, fontSize: 14, color: '#fff' }}>rabbit hole</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 142, padding: 20, overflow: 'hidden', backgroundColor: digColors.trailHeader },
  title: { width: '68%', fontFamily: fonts.serif, fontSize: 27, lineHeight: 31, color: digColors.trailHeaderText },
  steps: { fontFamily: fonts.sansSemiBold, fontSize: 14, marginTop: 6, color: digColors.trailHeaderText },
  rabbit: { position: 'absolute', right: -8, bottom: -18, transform: [{ rotate: '38deg' }] },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 18, paddingVertical: 13 },
  picture: { width: 56, height: 56, borderRadius: 14 },
  stopTitle: { fontFamily: fonts.serif, fontSize: 18, color: '#fff' },
  stopHook: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 18, marginVertical: 2, color: '#fff' },
  credit: { flex: 1, fontFamily: fonts.sans, fontSize: 11.5, lineHeight: 16, color: '#fff' },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: digColors.trailFooter,
  },
});
