import { useQueries, useQuery } from '@tanstack/react-query';

import { DIG_ENABLED } from '@/constants/dig';
import { supabase } from '@/lib/supabase/client';
import type { FeedCard } from '@/lib/supabase/queries/feed';

export type DigArticle = Pick<FeedCard, 'pageId' | 'title' | 'extract' | 'thumbnailUrl' | 'sourceUrl'>;

export interface DigDoor {
  /** The sentence that makes someone want to open the door. */
  hook: string;
  article: DigArticle;
}

/** Three doors per article; articles without doors are missing. */
export type DigDoors = Map<number, DigDoor[]>;

async function fetchDigStarts(): Promise<Set<number>> {
  const { data, error } = await supabase.from('dig_starts').select('article_pageid').eq('lang', 'en');
  if (error) throw error;
  return new Set(data.map((row) => row.article_pageid));
}

async function fetchDigPath(pageId: number): Promise<DigDoors> {
  const { data, error } = await supabase.rpc('get_dig_path', { p_pageid: pageId });
  if (error) throw error;
  const doors: DigDoors = new Map();
  for (const row of data) {
    const article: DigArticle = {
      pageId: row.door_pageid,
      title: row.title,
      extract: row.extract,
      thumbnailUrl: row.thumbnail_url,
      sourceUrl: row.source_url,
    };
    doors.set(row.article_pageid, [...(doors.get(row.article_pageid) ?? []), { hook: row.hook, article }]);
  }
  return doors;
}

/** Start cards the user has not swiped yet, the ones from their interests first. */
export async function fetchDigCards(exclude: number[], limit: number): Promise<FeedCard[]> {
  const { data, error } = await supabase.rpc('get_dig_cards', { p_exclude: exclude, p_limit: limit });
  if (error) throw error;
  return data.map((row) => ({
    pageId: row.wikipedia_pageid,
    lang: 'en',
    title: row.title,
    extract: row.extract,
    thumbnailUrl: row.thumbnail_url,
    sourceUrl: row.source_url,
    categoryId: row.category_id,
  }));
}

/** The cards that show the Dig row. */
export function useDigStartsQuery() {
  return useQuery({ queryKey: ['dig-starts'], queryFn: fetchDigStarts, enabled: DIG_ENABLED, staleTime: Infinity });
}

const digPathQuery = (pageId: number) => ({
  queryKey: ['dig-path', pageId],
  queryFn: () => fetchDigPath(pageId),
  enabled: DIG_ENABLED,
  staleTime: Infinity,
});

/** Every door below one card. */
export function useDigPathQuery(pageId: number) {
  return useQuery(digPathQuery(pageId));
}

/** Loads the doors of cards about to be on top, so falling in never waits for them. */
export function usePrefetchDigPaths(pageIds: number[]) {
  useQueries({ queries: pageIds.map(digPathQuery) });
}
