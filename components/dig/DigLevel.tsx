import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { ArticleImage } from '@/components/card/ArticleImage';
import { ArticleWindow } from '@/components/dig/ArticleWindow';
import type { DigStop } from '@/components/dig/DigJourney';
import { DoorCard } from '@/components/dig/DoorCard';
import { RabbitIcon } from '@/components/dig/RabbitIcon';
import { WikipediaCredit } from '@/components/dig/WikipediaCredit';
import { DIG_MAX_DEPTH, DIG_PALETTES, digColors } from '@/constants/dig';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import type { DigDoor } from '@/lib/supabase/queries/dig';

interface DigLevelProps {
  path: DigStop[];
  /** Empty at the bottom, or where the tunnel ends. */
  doors: DigDoor[];
  onOpenDoor: (door: DigDoor) => void;
  onSurface: () => void;
}

export function DigLevel({ path, doors, onOpenDoor, onSurface }: DigLevelProps) {
  const insets = useSafeAreaInsets();
  const depth = path.length - 1;
  const { article, hook } = path[depth];
  // The edge already has the colours of the first level.
  const palette = DIG_PALETTES[Math.max(1, depth)];
  const text = { color: palette.text };
  const atBottom = depth === DIG_MAX_DEPTH;

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: palette.background }}>
      <StatusBar style="light" />
      <View style={styles.bar}>
        <View style={styles.depth}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {[1, 2, 3].map((step) => (
              <View key={step} style={[styles.step, { backgroundColor: palette.text, opacity: step <= depth ? 1 : 0.25 }]} />
            ))}
          </View>
          <Text style={[styles.depthText, text]}>{depth ? t('dig.level', { level: depth }) : t('dig.atTheEdge')}</Text>
        </View>
        <Pressable onPress={onSurface} accessibilityRole="button" style={[styles.surface, { borderColor: palette.text }]}>
          <Text style={[styles.depthText, text]}>{depth ? t('dig.surfaceCta') : t('dig.backCta')}</Text>
        </Pressable>
      </View>

      {/* A new scroll view per level, so each one starts at the top. */}
      <ScrollView key={depth} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 22 + insets.bottom }}>
        {depth === 0 ? (
          <View style={styles.start}>
            <ArticleWindow uri={article.thumbnailUrl} depth={0} size={74} style={styles.startPicture} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.startTitle, text]}>{article.title}</Text>
              <Text style={[styles.startBody, text]}>{t('dig.savedToLikes')}</Text>
              <WikipediaCredit sourceUrl={article.sourceUrl} color={palette.text} />
            </View>
          </View>
        ) : (
          <>
            <Animated.Text entering={FadeInDown.duration(400)} style={[styles.hook, text]}>
              <Text style={{ fontFamily: fonts.serifRegular }}>{path[depth - 1].article.title} → </Text>
              {hook}
            </Animated.Text>
            <Animated.View entering={FadeInDown.duration(450)} style={styles.sheet}>
              <View style={{ height: 200 }}>
                <ArticleImage
                  uri={article.thumbnailUrl}
                  fallback={<View style={{ flex: 1, backgroundColor: palette.layers[1] }} />}
                />
                {/* Torn paper around the picture, in the level's colours. */}
                <Svg style={StyleSheet.absoluteFill} viewBox="0 0 354 200" preserveAspectRatio="none" pointerEvents="none">
                  <Path
                    fillRule="evenodd"
                    fill={palette.layers[2]}
                    d="M-9-9H363V209H-9zM60-2 312 3 366 88 336 210 24 204-10 104z"
                  />
                  <Path
                    fillRule="evenodd"
                    fill={palette.layers[3]}
                    d="M-9-9H363V209H-9zM38-6 332-5 376 96 348 214 10 213-20 90z"
                  />
                </Svg>
              </View>
              <View style={{ paddingHorizontal: 18, paddingTop: 15, paddingBottom: 16 }}>
                <Text style={styles.title}>{article.title}</Text>
                <Text style={styles.extract} numberOfLines={6}>
                  {article.extract}
                </Text>
                <View style={styles.credit}>
                  <WikipediaCredit sourceUrl={article.sourceUrl} />
                </View>
              </View>
            </Animated.View>
          </>
        )}

        {doors.length > 0 ? (
          <>
            <Text style={[styles.ask, text]}>{depth ? t('dig.nextDoors') : t('dig.firstDoors')}</Text>
            {doors.map((door, index) => (
              <DoorCard
                key={door.article.pageId}
                door={door}
                index={index}
                depth={depth + 1}
                onPress={() => onOpenDoor(door)}
              />
            ))}
          </>
        ) : (
          <Animated.View entering={FadeInDown.duration(500).delay(200)}>
            <View style={styles.end}>
              <RabbitIcon size={74} />
              <Text style={[styles.endTitle, text]}>{atBottom ? t('dig.bottomTitle') : t('dig.endTitle')}</Text>
              <Text style={[styles.endBody, text]}>
                {atBottom ? t('dig.bottomBody', { from: path[0].article.title, to: article.title }) : t('dig.endBody')}
              </Text>
            </View>
            <Pressable onPress={onSurface} accessibilityRole="button" style={styles.trailButton}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink }}>{t('dig.seeTrailCta')}</Text>
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12 },
  depth: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  step: { width: 18, height: 6, borderRadius: 3 },
  depthText: { fontFamily: fonts.sansBold, fontSize: 14 },
  surface: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 99,
    borderWidth: 1.5,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  start: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 2, marginBottom: 6 },
  startPicture: { width: 74, height: 74, borderRadius: 18 },
  startTitle: { fontFamily: fonts.serif, fontSize: 25, lineHeight: 29 },
  startBody: { fontFamily: fonts.sans, fontSize: 14, marginTop: 2, opacity: 0.85 },
  hook: { fontFamily: fonts.serif, fontSize: 15.5, lineHeight: 21, marginHorizontal: 4, marginBottom: 12 },
  sheet: { borderRadius: 22, overflow: 'hidden', backgroundColor: digColors.paper },
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 31, color: colors.ink },
  extract: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 21, marginTop: 8, color: colors.inkSecondary },
  credit: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.neutralWash },
  ask: { fontFamily: fonts.serif, fontSize: 20, marginHorizontal: 4, marginTop: 22, marginBottom: 10 },
  end: { alignItems: 'center', paddingHorizontal: 10, paddingTop: 26, paddingBottom: 14 },
  endTitle: { fontFamily: fonts.serif, fontSize: 25, marginTop: 6 },
  endBody: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 21, marginTop: 6, textAlign: 'center', opacity: 0.85 },
  trailButton: {
    minHeight: 52,
    marginTop: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: digColors.paper,
  },
});
