import { useQuery } from '@tanstack/react-query';

import { DIG_ENABLED, DIG_START_PAGE_IDS } from '@/constants/dig';
import { supabase } from '@/lib/supabase/client';
import type { FeedCard } from '@/lib/supabase/queries/feed';

export type DigArticle = Pick<FeedCard, 'pageId' | 'title' | 'extract' | 'thumbnailUrl' | 'sourceUrl'>;

export interface DigDoor {
  /** The sentence that makes someone want to open the door. */
  hook: string;
  article: DigArticle;
}

export interface DigData {
  startCards: FeedCard[];
  /** Three doors per article; articles without doors are missing. */
  doorsByArticle: Map<number, DigDoor[]>;
}

// All doors at once: the set is small and hand-checked, and going down never waits on the network.
async function fetchDig(): Promise<DigData> {
  const [doors, starts] = await Promise.all([
    supabase
      .from('dig_doors')
      .select('article_pageid, hook, door:articles_cache!dig_doors_door_fkey(wikipedia_pageid, title, extract, thumbnail_url, source_url)')
      .eq('lang', 'en')
      .order('position'),
    supabase.from('articles_cache').select('*').eq('lang', 'en').in('wikipedia_pageid', DIG_START_PAGE_IDS),
  ]);
  if (doors.error) throw doors.error;
  if (starts.error) throw starts.error;

  const doorsByArticle = new Map<number, DigDoor[]>();
  for (const { article_pageid, hook, door } of doors.data) {
    const article: DigArticle = {
      pageId: door.wikipedia_pageid,
      title: door.title,
      extract: door.extract,
      thumbnailUrl: door.thumbnail_url,
      sourceUrl: door.source_url,
    };
    doorsByArticle.set(article_pageid, [...(doorsByArticle.get(article_pageid) ?? []), { hook, article }]);
  }

  const startCards = DIG_START_PAGE_IDS.flatMap((pageId) => {
    const row = starts.data.find((r) => r.wikipedia_pageid === pageId);
    if (!row) return [];
    return {
      pageId,
      lang: row.lang,
      title: row.title,
      extract: row.extract,
      thumbnailUrl: row.thumbnail_url,
      sourceUrl: row.source_url,
      categoryId: row.categories[0],
    };
  });

  return { startCards, doorsByArticle };
}

export function useDigQuery() {
  return useQuery({
    queryKey: ['dig'],
    queryFn: fetchDig,
    enabled: DIG_ENABLED,
    staleTime: Infinity,
    // The feed waits for this, so a failure must not hold it up for long.
    retry: 1,
  });
}
