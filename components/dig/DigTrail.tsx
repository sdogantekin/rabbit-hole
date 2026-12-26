import { StatusBar } from 'expo-status-bar';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArticleWindow } from '@/components/dig/ArticleWindow';
import { DigBackButton } from '@/components/dig/DigBackButton';
import type { DigStop } from '@/components/dig/DigJourney';
import { RabbitIcon } from '@/components/dig/RabbitIcon';
import { digColors } from '@/constants/dig';
import { colors, fonts } from '@/constants/theme';
import { WIKIPEDIA_LICENSE_NAME, WIKIPEDIA_LICENSE_URL } from '@/constants/wikipedia-license';
import { t } from '@/lib/localization';

const STEP_KEYS = ['one', 'two', 'three'];

interface DigTrailProps {
  path: DigStop[];
  onLeave: () => void;
}

// What the user passed on the way down, and the way back to the feed.
export function DigTrail({ path, onLeave }: DigTrailProps) {
  const insets = useSafeAreaInsets();
  const steps = path.length - 1;

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.appBackground }}>
      <StatusBar style="dark" />
      <View style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
        <DigBackButton color={colors.ink} onPress={onLeave} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 22 + insets.bottom }}>
        <Animated.View entering={FadeInDown.duration(500)} style={styles.poster}>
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
              <ArticleWindow uri={article.thumbnailUrl} depth={depth} size={56} style={styles.picture} />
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
            </Text>
            <Text style={{ fontFamily: fonts.serif, fontSize: 14, color: '#fff' }}>rabbit hole</Text>
          </View>
        </Animated.View>
        <Pressable onPress={onLeave} accessibilityRole="button" style={styles.button}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: '#fff' }}>{t('dig.backToFeedCta')}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { borderRadius: 24, overflow: 'hidden' },
  header: { minHeight: 142, padding: 20, overflow: 'hidden', backgroundColor: digColors.trailHeader },
  title: { width: '68%', fontFamily: fonts.serif, fontSize: 27, lineHeight: 31, color: digColors.trailHeaderText },
  steps: { fontFamily: fonts.sansSemiBold, fontSize: 14, marginTop: 6, color: digColors.trailHeaderText },
  rabbit: { position: 'absolute', right: -8, bottom: -18, transform: [{ rotate: '38deg' }] },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 18, paddingVertical: 13 },
  picture: { width: 56, height: 56, borderRadius: 14 },
  stopTitle: { fontFamily: fonts.serif, fontSize: 18, color: '#fff' },
  stopHook: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 18, marginVertical: 2, color: '#fff' },
  credit: { flex: 1, fontFamily: fonts.sans, fontSize: 12, color: '#fff' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 13, backgroundColor: digColors.trailFooter },
  button: {
    minHeight: 52,
    marginTop: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
});
