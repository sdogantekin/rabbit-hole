import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ArticleWindow } from '@/components/dig/ArticleWindow';
import { digColors } from '@/constants/dig';
import { colors, fonts } from '@/constants/theme';
import type { DigDoor } from '@/lib/supabase/queries/dig';

interface DoorCardProps {
  door: DigDoor;
  index: number;
  /** Depth the door leads to. */
  depth: number;
  onPress: () => void;
}

export function DoorCard({ door, index, depth, onPress }: DoorCardProps) {
  return (
    <Animated.View entering={FadeInDown.duration(450).delay(100 + index * 90)}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row',
          minHeight: 108,
          marginBottom: 11,
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: digColors.paper,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <ArticleWindow uri={door.article.thumbnailUrl} depth={depth} size={104} style={{ width: 104 }} />
        <View style={{ flex: 1, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 12 }}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 20, color: colors.ink }}>{door.hook}</Text>
          <Text
            style={{
              marginTop: 6,
              fontFamily: fonts.serif,
              fontSize: 15.5,
              // The third door is the most surprising one.
              color: index === 2 ? digColors.oddDoorTitle : digColors.doorTitle,
            }}
          >
            {door.article.title} ›
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
