import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { DIG_CARD_INTERVAL, DIG_ENABLED, DIG_FIRST_CARD_INDEX } from '@/constants/dig';
import { trackEvent } from '@/lib/analytics';
import { supabase } from '@/lib/supabase/client';
import { fetchDigCards } from '@/lib/supabase/queries/dig';
import { useBadgeCelebrationStore } from '@/lib/store/badge-celebration-store';
import { useDailyDigStore } from '@/lib/store/daily-dig-store';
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

interface NextBatchInput {
  batchSize: number;
  /** Cards already in the deck. */
  deckPageIds: number[];
}

interface SubmitSwipeInput {
  pageId: number;
  lang?: string;
  direction: 'like' | 'skip';
  categoryId: string;
  /** For analytics only: the card could be dug into, and the like came from digging. */
  hadDig: boolean;
  viaDig: boolean;
}

async function fetchFeedCards(batchSize: number): Promise<FeedCard[]> {
  const { data, error } = await supabase.functions.invoke<{ cards: FeedCard[] }>('get-feed', {
    body: { batchSize },
  });
  if (error) throw error;
  return data?.cards ?? [];
}

// Without Dig this is just the feed's own batch. Cards to dig into are an extra: if they can't be
// loaded, the feed goes on without them.
async function fetchNextBatch({ batchSize, deckPageIds }: NextBatchInput): Promise<FeedCard[]> {
  if (!DIG_ENABLED) return fetchFeedCards(batchSize);
  const plannedPageIds = () => useDailyDigStore.getState().plan.map((dig) => dig.pageId);
  const [cards, foundDigCards] = await Promise.all([
    fetchFeedCards(batchSize),
    fetchDigCards([...deckPageIds, ...plannedPageIds()], Math.round(batchSize / (DIG_CARD_INTERVAL - 1))).catch(() => []),
  ]);
  // Cards waiting for their daily notification stay out of the feed. Looked at again here, because
  // the plan is made while the first cards load.
  const planned = new Set(plannedPageIds());
  const digCards = foundDigCards.filter((card) => !planned.has(card.pageId));
  const digPageIds = new Set(digCards.map((card) => card.pageId));
  const mixed = cards.filter((card) => !digPageIds.has(card.pageId) && !planned.has(card.pageId));
  digCards.forEach((card, i) => mixed.splice(DIG_FIRST_CARD_INDEX + i * DIG_CARD_INTERVAL, 0, card));
  return mixed;
}

async function submitSwipe(
  { pageId, lang, direction, categoryId }: SubmitSwipeInput,
): Promise<{ newlyEarnedBadges: string[]; newLevel: number | null }> {
  const { data, error } = await supabase.functions.invoke<{
    newlyEarnedBadges: string[];
    newLevel: number | null;
  }>('score-swipe', {
    body: { pageId, lang, direction, categoryId, timezone: getLocalTimezone() },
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
    mutationFn: fetchNextBatch,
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
      trackEvent('swipe', {
        direction: variables.direction,
        category_id: variables.categoryId,
        had_dig: variables.hadDig,
        via_dig: variables.viaDig,
      });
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
