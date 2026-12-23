-- The feed now serves only articles that passed wiki-proxy's filters (design.md §3). Every
-- topic's pool was filled before this. Older rows stay for saved articles, quizzes and badges.
create or replace function public.get_unseen_articles_for_category(
  p_user_id uuid,
  p_category_id text,
  p_lang text,
  p_limit int
)
returns setof public.articles_cache
language sql
as $$
  select ac.*
  from public.articles_cache ac
  where ac.lang = p_lang
    and ac.in_feed
    and p_category_id = any(ac.categories)
    and not exists (
      select 1 from public.swipes s
      where s.user_id = p_user_id
        and s.article_lang = p_lang
        and s.article_pageid = ac.wikipedia_pageid
    )
  order by random()
  limit p_limit;
$$;
