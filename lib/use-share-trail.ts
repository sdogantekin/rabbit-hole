import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import Share from 'react-native-share';

import type { DigStop } from '@/components/dig/DigJourney';
import { DIG_LINK_BASE } from '@/constants/dig';
import { t } from '@/lib/localization';
import { useReviewStore } from '@/lib/store/review-store';
import { digPhotosQuery, type DigPhoto } from '@/lib/supabase/queries/dig';

// Sharing takes two steps: with `photos` set, the page draws the picture, and its file goes to
// `sharePicture`. The link carries only the start article's number.
export function useShareTrail(path: DigStop[], onShared: () => void) {
  const queryClient = useQueryClient();
  const [photos, setPhotos] = useState<Map<number, DigPhoto> | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const from = path[0].article;
  const to = path[path.length - 1].article;

  const finish = () => {
    setPhotos(null);
    setIsSharing(false);
  };

  const fail = (error: unknown) => {
    console.error('[dig] share failed', error);
    setHasFailed(true);
    useReviewStore.getState().markError();
    finish();
  };

  const start = () => {
    setIsSharing(true);
    setHasFailed(false);
    queryClient.fetchQuery(digPhotosQuery(path.map((stop) => stop.article.pageId))).then(setPhotos, fail);
  };

  const sharePicture = (uri: string) => {
    const message = `${t('dig.shareMessage', { from: from.title, to: to.title })} ${DIG_LINK_BASE}?id=${from.pageId}`;
    Share.open({ url: uri, type: 'image/jpeg', message, failOnCancel: false }).then(() => {
      onShared();
      finish();
    }, fail);
  };

  return { start, photos, sharePicture, fail, isSharing, hasFailed };
}
