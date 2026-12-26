import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DigBackButton } from '@/components/dig/DigBackButton';
import type { DigStop } from '@/components/dig/DigJourney';
import { DigPoster } from '@/components/dig/DigPoster';
import { DigSharePicture } from '@/components/dig/DigSharePicture';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import type { DigArticle } from '@/lib/supabase/queries/dig';
import { useShareTrail } from '@/lib/use-share-trail';

interface DigTrailProps {
  path: DigStop[];
  /** Where the friend who shared the link ended up. Stays off the shared picture. */
  friendEnd?: DigArticle;
  onLeave: () => void;
  /** The share sheet was open; whether anything was sent is unknown. */
  onShared: () => void;
}

// The whole way down, to share or to leave for the feed.
export function DigTrail({ path, friendEnd, onLeave, onShared }: DigTrailProps) {
  const insets = useSafeAreaInsets();
  const { start, photos, sharePicture, fail, isSharing, hasFailed } = useShareTrail(path, onShared);

  const end = path[path.length - 1].article;

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.appBackground }}>
      <StatusBar style="dark" />
      <View style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
        <DigBackButton color={colors.ink} onPress={onLeave} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 22 + insets.bottom }}>
        <Animated.View entering={FadeInDown.duration(500)} style={styles.poster}>
          <DigPoster path={path} />
        </Animated.View>
        {friendEnd ? (
          <Text style={styles.friend}>
            {friendEnd.pageId === end.pageId
              ? t('dig.sameEnd', { end: end.title })
              : t('dig.otherEnd', { friendEnd: friendEnd.title, end: end.title })}
          </Text>
        ) : null}
        <Pressable
          onPress={start}
          disabled={isSharing}
          accessibilityRole="button"
          style={[styles.button, { marginTop: 14, backgroundColor: colors.ink }]}
        >
          <Text style={[styles.buttonText, { color: '#fff' }]}>
            {isSharing ? t('dig.sharing') : t('dig.shareCta')}
          </Text>
        </Pressable>
        {hasFailed ? <Text style={styles.error}>{t('dig.shareError')}</Text> : null}
        <Pressable
          onPress={onLeave}
          accessibilityRole="button"
          style={[styles.button, { marginTop: 10, borderWidth: 1.5, borderColor: colors.ink }]}
        >
          <Text style={[styles.buttonText, { color: colors.ink }]}>{t('dig.backToFeedCta')}</Text>
        </Pressable>
      </ScrollView>
      {photos ? <DigSharePicture path={path} photos={photos} onReady={sharePicture} onError={fail} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { borderRadius: 24, overflow: 'hidden' },
  friend: { marginTop: 16, marginHorizontal: 8, fontFamily: fonts.sans, fontSize: 15, lineHeight: 21, textAlign: 'center', color: colors.ink },
  button: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.sansBold, fontSize: 15 },
  error: { marginTop: 8, fontFamily: fonts.sans, fontSize: 13, textAlign: 'center', color: colors.inkSecondary },
});
