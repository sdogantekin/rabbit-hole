import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArticleImage } from '@/components/card/ArticleImage';
import { WikipediaCredit } from '@/components/card/WikipediaCredit';
import { ArticleWindow } from '@/components/dig/ArticleWindow';
import type { DigStop } from '@/components/dig/DigJourney';
import { DigTopBar } from '@/components/dig/DigTopBar';
import { DoorCard } from '@/components/dig/DoorCard';
import { RabbitIcon } from '@/components/dig/RabbitIcon';
import { DIG_MAX_DEPTH, DIG_PALETTES, digColors } from '@/constants/dig';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import type { DigArticle, DigDoor } from '@/lib/supabase/queries/dig';

interface DigLevelProps {
  path: DigStop[];
  isLiked: boolean;
  /** Empty at the bottom, or where the tunnel ends; missing while they load. */
  doors?: DigDoor[];
  /** Where the friend who shared the link ended up; shown above the first doors. */
  friendEnd?: DigArticle;
  onRetryDoors?: () => void;
  onOpenDoor: (door: DigDoor) => void;
  /** Open on the doors instead of the article: the user came back for another one. */
  startAtDoors: boolean;
  onBack: () => void;
  onTryAnotherDoor: () => void;
  onSeeTrail: () => void;
}

export function DigLevel({
  path,
  isLiked,
  doors,
  friendEnd,
  onRetryDoors,
  onOpenDoor,
  startAtDoors,
  onBack,
  onTryAnotherDoor,
  onSeeTrail,
}: DigLevelProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const depth = path.length - 1;
  const { article, hook } = path[depth];
  // The edge already has the colours of the first level.
  const palette = DIG_PALETTES[Math.max(1, depth)];
  const text = { color: palette.text };
  const atBottom = depth === DIG_MAX_DEPTH;

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: palette.background }}>
      <StatusBar style="light" />
      <DigTopBar path={path} color={palette.text} onBack={onBack} onFinish={depth ? onSeeTrail : undefined} />

      {/* A new scroll view per level, so each one starts at the top. */}
      <ScrollView
        key={depth}
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 22 }}
      >
        {depth === 0 ? (
          <View style={styles.start}>
            <ArticleWindow uri={article.thumbnailUrl} depth={0} size={74} style={styles.startPicture} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.startTitle, text]}>{article.title}</Text>
              {isLiked ? <Text style={[styles.startBody, text]}>{t('dig.savedToLikes')}</Text> : null}
            </View>
          </View>
        ) : (
          <>
            <Animated.Text entering={FadeInDown.duration(400)} style={[styles.hook, text]}>
              <Text style={{ fontFamily: fonts.serifRegular }}>{path[depth - 1].article.title} → </Text>
              {hook}
            </Animated.Text>
            <Animated.View entering={FadeInDown.duration(450)} style={styles.sheet}>
              <View style={{ height: 240 }}>
                <ArticleImage
                  uri={article.thumbnailUrl}
                  fallback={<View style={{ flex: 1, backgroundColor: palette.layers[1] }} />}
                />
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

        {!doors ? (
          <Text style={[styles.startBody, text, { marginHorizontal: 4, marginTop: 22 }]} onPress={onRetryDoors}>
            {onRetryDoors ? t('dig.doorsError') : t('dig.doorsLoading')}
          </Text>
        ) : doors.length > 0 ? (
          <>
            {depth === 0 && friendEnd ? (
              <View style={styles.friend}>
                <Text style={[styles.friendText, text]}>
                  {t('dig.friendWent', { from: article.title, to: friendEnd.title })}
                </Text>
              </View>
            ) : null}
            <Text
              style={[styles.ask, text]}
              onLayout={({ nativeEvent }) => {
                if (startAtDoors) scrollRef.current?.scrollTo({ y: nativeEvent.layout.y - 10, animated: false });
              }}
            >
              {depth ? t('dig.nextDoors') : t('dig.firstDoors')}
            </Text>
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
        ) : null}
      </ScrollView>

      {/* Below the scroll view, not over it, so it never hides the article. */}
      {!doors || doors.length > 0 ? null : (
        <View style={styles.actions}>
          <View style={styles.end}>
            <RabbitIcon size={56} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.endTitle, text]}>{atBottom ? t('dig.bottomTitle') : t('dig.endTitle')}</Text>
              <Text style={[styles.endBody, text]}>
                {atBottom ? t('dig.bottomBody', { from: path[0].article.title, to: article.title }) : t('dig.endBody')}
              </Text>
            </View>
          </View>
          {atBottom ? null : (
            <Pressable onPress={onTryAnotherDoor} accessibilityRole="button" style={[styles.button, styles.mainButton]}>
              <Text style={[styles.buttonText, { color: colors.ink }]}>{t('dig.tryAnotherCta')}</Text>
            </Pressable>
          )}
          <Pressable
            onPress={onSeeTrail}
            accessibilityRole="button"
            style={[styles.button, atBottom ? styles.mainButton : { borderWidth: 1.5, borderColor: palette.text }]}
          >
            <Text style={[styles.buttonText, { color: atBottom ? colors.ink : palette.text }]}>{t('dig.seeTrailCta')}</Text>
          </Pressable>
        </View>
      )}

      {/* Behind Android's navigation buttons: a lighter tone of the page, because the buttons stay
          dark. On Android 11-14 the system ignores expo-navigation-bar's request for light ones. iPhones have no
          buttons there. */}
      <View
        style={{
          height: insets.bottom,
          backgroundColor: Platform.OS === 'ios' ? palette.background : palette.layers[1],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  start: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 2, marginBottom: 6 },
  startPicture: { width: 74, height: 74, borderRadius: 18 },
  startTitle: { fontFamily: fonts.serif, fontSize: 25, lineHeight: 29 },
  startBody: { fontFamily: fonts.sans, fontSize: 14, marginTop: 2, opacity: 0.85 },
  hook: { fontFamily: fonts.serif, fontSize: 15.5, lineHeight: 21, marginHorizontal: 4, marginBottom: 12 },
  sheet: { borderRadius: 22, overflow: 'hidden', backgroundColor: digColors.paper },
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 31, color: colors.ink },
  extract: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 21, marginTop: 8, color: colors.inkSecondary },
  credit: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.neutralWash },
  friend: { marginTop: 16, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'rgba(23,48,42,0.35)' },
  friendText: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 21 },
  ask: { fontFamily: fonts.serif, fontSize: 20, marginHorizontal: 4, marginTop: 22, marginBottom: 10 },
  end: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  endTitle: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 27 },
  endBody: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 19, marginTop: 2, opacity: 0.85 },
  actions: { paddingHorizontal: 18, paddingVertical: 12, gap: 10 },
  button: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  mainButton: { backgroundColor: digColors.paper },
  buttonText: { fontFamily: fonts.sansBold, fontSize: 15 },
});
