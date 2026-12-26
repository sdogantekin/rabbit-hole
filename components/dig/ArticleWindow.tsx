import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path, Polygon } from 'react-native-svg';

import { DIG_PALETTES, heptagon } from '@/constants/dig';

const HOLE = heptagon(80, 0.05);

interface ArticleWindowProps {
  uri: string | null;
  depth: number;
  /** Width of the heptagon frame. */
  size: number;
  style?: StyleProp<ViewStyle>;
  /** The picture has loaded, or failed to. */
  onSettled?: (isLoaded: boolean) => void;
}

// An article's picture, seen through a hole in layers of paper in the depth's colours.
export function ArticleWindow({ uri, depth, size, style, onSettled }: ArticleWindowProps) {
  const { layers } = DIG_PALETTES[depth];
  // Tall pictures are mostly portraits: keep the face.
  const [isTall, setIsTall] = useState(false);

  return (
    <View
      style={[{ overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: layers[4] }, style]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size * 0.82, height: size * 0.82 }}
          contentFit="cover"
          contentPosition={isTall ? 'top' : 'center'}
          onLoad={({ source }) => {
            setIsTall(source.height > source.width);
            onSettled?.(true);
          }}
          onError={() => onSettled?.(false)}
          accessible={false}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        {/* Wider than the frame itself, so the outer layer isn't cut off in a tall door. */}
        <Svg width={size * 1.4} height={size * 1.4} viewBox="-40 -40 280 280">
          <Path d={ring(180)} fill={layers[4]} fillRule="evenodd" />
          <G opacity={0.3} transform="translate(0 3)">
            <Path d={ring(114)} fill="#000000" fillRule="evenodd" />
          </G>
          <Path d={ring(112)} fill={layers[3]} fillRule="evenodd" />
          <G opacity={0.3} transform="translate(0 3)">
            <Path d={ring(97, -0.05)} fill="#000000" fillRule="evenodd" />
          </G>
          <Path d={ring(95, -0.05)} fill={layers[1]} fillRule="evenodd" />
          <Polygon points={HOLE} fill={layers[2]} opacity={uri ? 0.2 : 1} />
          <Polygon points={HOLE} fill="none" stroke="#000000" strokeOpacity={0.33} strokeWidth={3} />
        </Svg>
      </View>
    </View>
  );
}

function ring(radius: number, rotation = 0): string {
  return `M${heptagon(radius, rotation)}Z M${HOLE}Z`;
}
