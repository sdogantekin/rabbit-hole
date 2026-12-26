import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { ArticleImage } from '@/components/card/ArticleImage';
import { DigRow, type DigOrigin } from '@/components/dig/DigRow';
import { getCategoryColor } from '@/constants/category-colors';
import { Ionicons } from '@/constants/icons';
import { INTEREST_CATEGORIES } from '@/constants/interest-categories';
import { colors, fonts } from '@/constants/theme';
import { WIKIPEDIA_LICENSE_NAME } from '@/constants/wikipedia-license';
import { t } from '@/lib/localization';
import type { FeedCard } from '@/lib/supabase/queries/feed';

const EXTRACT_LINE_HEIGHT = 20;
const MAX_EXTRACT_LINES = 4;

interface ArticleCardProps {
  card: FeedCard;
  /** Left out when the card has no doors; the Dig row is then not shown. */
  onDig?: (origin: DigOrigin) => void;
}

export function ArticleCard({ card, onDig }: ArticleCardProps) {
  // The extract gives way when a long title, the Dig row or a small screen leaves less room.
  const [extractLines, setExtractLines] = useState(MAX_EXTRACT_LINES);
  const category = INTEREST_CATEGORIES.find((c) => c.id === card.categoryId);
  const accentColor = getCategoryColor(card.categoryId);

  return (
    <View
      style={{
        flex: 1,
        overflow: 'hidden',
        borderRadius: 24,
        backgroundColor: colors.surface,
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 4 },
      }}
    >
      <View style={{ height: '46%', width: '100%' }}>
        <ArticleImage
          uri={card.thumbnailUrl}
          fallback={
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: accentColor,
              }}
            >
              {category ? <Ionicons name={category.icon as never} size={44} color="#ffffff" /> : null}
            </View>
          }
        />
        {category ? (
          <View
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              paddingHorizontal: 11,
              paddingVertical: 5,
              borderRadius: 100,
              backgroundColor: accentColor,
            }}
          >
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 11, color: '#fff' }}>{category.label}</Text>
          </View>
        ) : null}
      </View>

      <View style={{ flex: 1, padding: 18, paddingTop: 16 }}>
        <Text
          style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink, marginBottom: 8, lineHeight: 26 }}
        >
          {card.title}
        </Text>
        <View
          style={{ flex: 1, overflow: 'hidden' }}
          onLayout={({ nativeEvent }) => {
            const lines = Math.floor(nativeEvent.layout.height / EXTRACT_LINE_HEIGHT);
            setExtractLines(Math.min(MAX_EXTRACT_LINES, Math.max(1, lines)));
          }}
        >
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 13.5,
              lineHeight: EXTRACT_LINE_HEIGHT,
              color: colors.inkSecondary,
            }}
            numberOfLines={extractLines}
          >
            {card.extract}
          </Text>
        </View>

        {onDig ? <DigRow onPress={onDig} /> : null}

        <Pressable
          onPress={() => Linking.openURL(card.sourceUrl)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingTop: 10,
            marginTop: 8,
            borderTopWidth: 1,
            borderTopColor: colors.neutralWash,
          }}
        >
          <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.inkFaint }}>
            {t('feed.card.attributionCta')}
          </Text>
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 11, color: colors.accent }}>
            Wikipedia ↗ · {WIKIPEDIA_LICENSE_NAME}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
