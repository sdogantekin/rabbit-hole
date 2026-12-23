import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { trackEvent } from '@/lib/analytics';
import { supabase } from '@/lib/supabase/client';
import { useBadgeCelebrationStore } from '@/lib/store/badge-celebration-store';
import { useLevelUpStore } from '@/lib/store/level-up-store';
import { getLocalTimezone } from '@/lib/timezone';

export interface FeedCard {
  pageId: number;
  lang: string;
  title: string;
  extract: string;
  thumbnailUrl: string | null;
  sourceUrl: string;
  categoryId: string;
}

interface SubmitSwipeInput {
  pageId: number;
  lang?: string;
  direction: 'like' | 'skip';
  categoryId: string;
}

async function fetchNextBatch(batchSize: number): Promise<FeedCard[]> {
  const { data, error } = await supabase.functions.invoke<{ cards: FeedCard[] }>('get-feed', {
    body: { batchSize },
  });
  if (error) throw error;
  return data?.cards ?? [];
}

async function submitSwipe(
  input: SubmitSwipeInput,
): Promise<{ newlyEarnedBadges: string[]; newLevel: number | null }> {
  const { data, error } = await supabase.functions.invoke<{
    newlyEarnedBadges: string[];
    newLevel: number | null;
  }>('score-swipe', {
    body: { ...input, timezone: getLocalTimezone() },
  });
  if (error) throw error;
  return { newlyEarnedBadges: data?.newlyEarnedBadges ?? [], newLevel: data?.newLevel ?? null };
}

async function fetchArticleFromCache(pageId: number, lang: string) {
  const { data, error } = await supabase
    .from('articles_cache')
    .select('*')
    .eq('wikipedia_pageid', pageId)
    .eq('lang', lang)
    .single();
  if (error) throw error;
  return data;
}

// get-feed is a non-idempotent read (its result depends on ever-growing swipe history) —
// modeled as a mutation rather than a query so nothing ever serves a cached/stale batch.
export function useFetchNextBatchMutation() {
  return useMutation({
    mutationFn: (batchSize: number) => fetchNextBatch(batchSize),
  });
}

// Streak/XP just changed server-side (score-swipe now calls record_daily_activity on every
// swipe, then evaluate_and_award_badges — D14, gamification.md §5) — invalidate so the
// header's streak/XP badge and the profile's badge shelf pick it up without a manual refresh.
// Tab screens stay mounted, so the Quiz unlock count and the profile's weight bars also need
// an explicit invalidation; only a like writes to saved_articles.
export function useSubmitSwipeMutation(userId: string | undefined) {
  const queryClient = useQueryClient();
  const announceBadges = useBadgeCelebrationStore((s) => s.announce);
  const announceLevelUp = useLevelUpStore((s) => s.announce);
  return useMutation({
    mutationFn: (input: SubmitSwipeInput) => submitSwipe(input),
    onSuccess: ({ newlyEarnedBadges, newLevel }, variables) => {
      trackEvent('swipe', { direction: variables.direction, category_id: variables.categoryId });
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
      queryClient.invalidateQueries({ queryKey: ['earned-badges', userId] });
      queryClient.invalidateQueries({ queryKey: ['user-interest-weights', userId] });
      if (variables.direction === 'like') {
        queryClient.invalidateQueries({ queryKey: ['saved-articles', userId] });
      }
      announceBadges(newlyEarnedBadges);
      announceLevelUp(newLevel);
    },
  });
}

export function articleCacheQueryKey(pageId: number, lang: string) {
  return ['article-cache', lang, pageId] as const;
}

// A genuine cacheable GET, unlike the batch fetch above — used by the reader view. Primed
// from the feed screen right after each batch fetch so tapping a card is instant.
export function useArticleCacheQuery(pageId: number, lang = 'en') {
  return useQuery({
    queryKey: articleCacheQueryKey(pageId, lang),
    queryFn: () => fetchArticleFromCache(pageId, lang),
  });
}

export function usePrimeArticleCache() {
  const queryClient = useQueryClient();
  return (card: FeedCard) => {
    queryClient.setQueryData(articleCacheQueryKey(card.pageId, card.lang), {
      wikipedia_pageid: card.pageId,
      lang: card.lang,
      title: card.title,
      extract: card.extract,
      thumbnail_url: card.thumbnailUrl,
      source_url: card.sourceUrl,
      categories: [card.categoryId],
      cached_at: new Date().toISOString(),
      ttl_expires_at: new Date().toISOString(),
    });
  };
}
