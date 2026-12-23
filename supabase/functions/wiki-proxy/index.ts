import { createServiceRoleClient } from '../_shared/supabase-client.ts';
import type { Database } from '../../../lib/supabase/types.ts';
import { collectFeedArticles } from './wikimedia.ts';

type ArticleRow = Database['public']['Tables']['articles_cache']['Row'];

const CACHE_TTL_DAYS = 21;
// Time spent on Wikimedia requests. The default suits a user waiting on their feed; filling
// the pool passes a longer one, capped below the Edge Function wall-clock limit.
const DEFAULT_DURATION_MS = 4_000;
const MAX_DURATION_MS = 100_000;

Deno.serve(async (req: Request) => {
  try {
    const { categoryId, count, maxDurationMs } = await req.json();
    if (typeof categoryId !== 'string' || typeof count !== 'number') {
      return Response.json({ error: 'categoryId and count are required' }, { status: 400 });
    }
    const durationMs = typeof maxDurationMs === 'number' ? Math.min(maxDurationMs, MAX_DURATION_MS) : DEFAULT_DURATION_MS;
    const deadline = Date.now() + durationMs;

    const supabase = createServiceRoleClient();

    const { data: category, error: categoryError } = await supabase
      .from('interest_categories')
      .select('search_query')
      .eq('id', categoryId)
      .single();
    if (categoryError || !category) {
      return Response.json({ error: 'unknown categoryId' }, { status: 400 });
    }

    const ttlExpiresAt = new Date(Date.now() + CACHE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const existingByPageId = new Map<number, ArticleRow>();
    const rowsToUpsert: ArticleRow[] = [];

    const { articles, rejected, throttled } = await collectFeedArticles({
      searchQuery: category.search_query,
      count,
      deadline,
      findKnown: async (candidates) => {
        const { data: existingRows, error } = await supabase
          .from('articles_cache')
          .select('*')
          .eq('lang', 'en')
          .in('wikipedia_pageid', candidates.map((c) => c.pageid));
        // Without this an unreadable cache would look empty, and the upsert below would
        // overwrite the categories that liked articles, badges and quizzes rely on.
        if (error) throw new Error(error.message);

        const known = new Set<number>();
        for (const row of existingRows ?? []) {
          existingByPageId.set(row.wikipedia_pageid, row);
          // Rows cached before the feed filters existed go through them like a new article.
          if (!row.in_feed) continue;
          known.add(row.wikipedia_pageid);
          if (!row.categories.includes(categoryId)) {
            rowsToUpsert.push({ ...row, categories: [...row.categories, categoryId] });
          }
        }
        return known;
      },
    });

    for (const article of articles) {
      const categories = existingByPageId.get(article.pageid)?.categories ?? [];
      rowsToUpsert.push({
        wikipedia_pageid: article.pageid,
        lang: 'en',
        title: article.title,
        extract: article.extract,
        thumbnail_url: article.thumbnailUrl,
        source_url: article.sourceUrl,
        categories: categories.includes(categoryId) ? categories : [...categories, categoryId],
        cached_at: new Date().toISOString(),
        ttl_expires_at: ttlExpiresAt,
        in_feed: true,
      });
    }

    if (rowsToUpsert.length > 0) {
      const { error: upsertError } = await supabase
        .from('articles_cache')
        .upsert(rowsToUpsert, { onConflict: 'lang,wikipedia_pageid' });
      if (upsertError) {
        return Response.json({ error: upsertError.message }, { status: 500 });
      }
    }

    console.log(`[wiki-proxy] ${categoryId}: ${rowsToUpsert.length} added, ${rejected.length} rejected, ${throttled} throttled`);
    return Response.json({ articlesAdded: rowsToUpsert.length, throttled });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
});
