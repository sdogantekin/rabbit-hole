import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  // Not Pressable's style function: on native, NativeWind copies it as an object and the whole
  // style is lost.
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Animated.View entering={FadeInDown.duration(450).delay(100 + index * 90)}>
      <Pressable
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        accessibilityRole="button"
        style={[styles.card, isPressed ? styles.pressed : null]}
      >
        <ArticleWindow uri={door.article.thumbnailUrl} depth={depth} size={104} style={styles.picture} />
        <View style={styles.body}>
          <Text style={styles.hook}>{door.hook}</Text>
          {/* The third door is the most surprising one. */}
          <Text style={[styles.title, { color: index === 2 ? digColors.oddDoorTitle : digColors.doorTitle }]}>
            {door.article.title} ›
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    minHeight: 108,
    marginBottom: 11,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: digColors.paper,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  picture: { width: 104 },
  body: { flex: 1, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  hook: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 20, color: colors.ink },
  title: { marginTop: 6, fontFamily: fonts.serif, fontSize: 15.5 },
});
