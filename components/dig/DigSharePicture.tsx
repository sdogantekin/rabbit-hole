import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import type { DigStop } from '@/components/dig/DigJourney';
import { DigPoster } from '@/components/dig/DigPoster';
import { t } from '@/lib/localization';
import type { DigArticle, DigPhoto } from '@/lib/supabase/queries/dig';

const WIDTH = 360;
// The last picture still needs a moment to be drawn after it loaded.
const DRAW_MS = 150;

interface DigSharePictureProps {
  path: DigStop[];
  photos: Map<number, DigPhoto>;
  onReady: (uri: string) => void;
  onError: (error: unknown) => void;
}

// Draws the trail out of sight and turns it into a picture once every photo is there. Photos
// without details or a free licence, and photos that fail to load, become empty frames.
export function DigSharePicture({ path, photos, onReady, onError }: DigSharePictureProps) {
  const viewRef = useRef<View>(null);
  const [settled, setSettled] = useState<ReadonlyMap<number, boolean>>(new Map());

  const isUsable = ({ pageId, thumbnailUrl }: DigArticle) => {
    const photo = photos.get(pageId);
    return !!thumbnailUrl && !!photo?.isShareable && showsFile(thumbnailUrl, photo.fileName);
  };
  const shown = path.map((stop) => stop.article).filter((a) => isUsable(a) && settled.get(a.pageId) !== false);
  const isComplete = shown.every((article) => settled.get(article.pageId));

  const credited = shown.flatMap(({ pageId }) => {
    const photo = photos.get(pageId);
    return photo?.needsCredit ? `${photo.author} ${photo.license}` : [];
  });
  const extraCredits = [
    ...(credited.length > 0 ? [t('dig.photoCredits', { credits: [...new Set(credited)].join(' · ') })] : []),
    t('dig.rabbitCredit'),
  ].join('. ');

  const capture = useEffectEvent(() => {
    captureRef(viewRef, { format: 'jpg', quality: 0.92 }).then(onReady, onError);
  });

  useEffect(() => {
    if (!isComplete) return;
    const timer = setTimeout(() => capture(), DRAW_MS);
    return () => clearTimeout(timer);
  }, [isComplete]);

  return (
    <View ref={viewRef} collapsable={false} style={styles.outOfSight} pointerEvents="none" aria-hidden>
      <DigPoster
        path={path}
        extraCredits={extraCredits}
        hidesPicture={(article) => !shown.includes(article)}
        onPictureSettled={(article, isLoaded) => setSettled((all) => new Map(all).set(article.pageId, isLoaded))}
      />
    </View>
  );
}

// The credit was looked up for one file; the article may have got another picture since.
function showsFile(thumbnailUrl: string, fileName: string): boolean {
  try {
    return decodeURIComponent(thumbnailUrl).split(/[/?]/).includes(fileName.replaceAll(' ', '_'));
  } catch {
    return false;
  }
}

const styles = StyleSheet.create({
  outOfSight: { position: 'absolute', top: 0, left: -2 * WIDTH, width: WIDTH },
});
