import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

// How much of an image "cover" may cut off before the whole image is shown instead.
const MAX_CROPPED_SHARE = 0.25;
const BACKDROP_BLUR_RADIUS = 20;

interface ArticleImageProps {
  uri: string | null;
  /** Shown when there is no image or it fails to load. */
  fallback: ReactNode;
}

// Fills its parent. Images that "cover" would crop too much are shown whole, on top of a
// blurred copy of themselves. Mount it with a new key to show another article's image.
export function ArticleImage({ uri, fallback }: ArticleImageProps) {
  // react-native's core Image silently renders nothing on failure, with no error signal to
  // react to — expo-image (Expo's recommended replacement, more robust with real-world CDN
  // quirks like a Wikimedia thumbnail still being generated on first request) gives us
  // onError, so a failed load falls back to the same category placeholder as "no thumbnail."
  const [failed, setFailed] = useState(false);
  const [boxRatio, setBoxRatio] = useState<number | null>(null);
  const [imageRatio, setImageRatio] = useState<number | null>(null);
  const [backdropReady, setBackdropReady] = useState(false);

  if (!uri || failed) return fallback;

  const measured = boxRatio !== null && imageRatio !== null;
  const croppedShare = measured ? 1 - Math.min(boxRatio / imageRatio, imageRatio / boxRatio) : 0;
  const showWhole = croppedShare > MAX_CROPPED_SHARE;
  // Hidden until the fit is known and the backdrop is there, so nothing jumps on screen.
  const visible = measured && (!showWhole || backdropReady);

  return (
    <View
      // Light, so transparent images (often dark line drawings) stay readable.
      style={{ flex: 1, backgroundColor: colors.surfaceMuted }}
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0 && layout.height > 0) setBoxRatio(layout.width / layout.height);
      }}
    >
      <View style={[StyleSheet.absoluteFill, { opacity: visible ? 1 : 0 }]}>
        {showWhole ? (
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            // Blurred once while loading, off the UI thread, so swiping only moves a bitmap.
            blurRadius={BACKDROP_BLUR_RADIUS}
            autoplay={false}
            accessible={false}
            onLoad={() => setBackdropReady(true)}
            onError={() => setBackdropReady(true)}
          />
        ) : null}
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit={showWhole ? 'contain' : 'cover'}
          onLoad={({ source }) => setImageRatio(source.width / source.height)}
          onError={() => setFailed(true)}
        />
      </View>
    </View>
  );
}
