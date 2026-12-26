import { useQueryClient } from '@tanstack/react-query';
import { Directory, File, Paths } from 'expo-file-system';
import { useState } from 'react';
import Share from 'react-native-share';

import type { DigStop } from '@/components/dig/DigJourney';
import { DIG_LINK_BASE } from '@/constants/dig';
import { t } from '@/lib/localization';
import { useReviewStore } from '@/lib/store/review-store';
import { digPhotosQuery, type DigPhoto } from '@/lib/supabase/queries/dig';
import { trailFileName } from '@/lib/trail-file-name';

// The share sheet shows the file's name, and view-shot's own name is a random number. Copies of
// earlier shares are removed here, not after sharing: the other app may still be reading the file.
async function copyWithName(uri: string, title: string): Promise<string> {
  const folder = new Directory(Paths.cache, 'shared-trails');
  if (folder.exists) folder.delete();
  folder.create();
  const copy = new File(folder, trailFileName(title));
  await new File(uri).copy(copy);
  return copy.uri;
}

// Sharing takes two steps: with `photos` set, the page draws the picture, and its file goes to
// `sharePicture`. The link carries only the numbers of the first and the last article.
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
    const message = `${t('dig.shareMessage', { from: from.title, to: to.title })} ${DIG_LINK_BASE}?id=${from.pageId}&to=${to.pageId}`;
    const title = t('dig.trailTitle', { from: from.title, to: to.title });
    copyWithName(uri, title)
      .then((url) => Share.open({ url, type: 'image/jpeg', title, message, failOnCancel: false }))
      .then(() => {
        onShared();
        finish();
      }, fail);
  };

  return { start, photos, sharePicture, fail, isSharing, hasFailed };
}
