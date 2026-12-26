-- Dig (design.md §7), larger set: which cards a journey can start from, and two
-- queries so the app loads one card's tunnel instead of every door. Only the app version with
-- Dig calls these; get-feed and the feed of older versions stay as they are.

create table public.dig_starts (
  lang text not null default 'en',
  article_pageid bigint not null,
  primary key (lang, article_pageid),
  foreign key (lang, article_pageid) references public.articles_cache (lang, wikipedia_pageid)
);

alter table public.dig_starts enable row level security;

create policy "dig starts are public read"
  on public.dig_starts for select
  to anon, authenticated
  using (true);
-- No insert/update/delete policy: only migrations write here.

-- Every door below one card: at most 3 + 9 + 27 rows.
create function public.get_dig_path(p_pageid bigint, p_lang text default 'en')
returns table (
  article_pageid bigint,
  hook text,
  door_pageid bigint,
  title text,
  "extract" text,
  thumbnail_url text,
  source_url text
)
language sql
stable
set search_path = ''
as $$
  with recursive tunnel (pageid, depth) as (
    select p_pageid, 0
    union
    select d.door_pageid, t.depth + 1
    from tunnel t
    join public.dig_doors d on d.lang = p_lang and d.article_pageid = t.pageid
    where t.depth < 2
  )
  select d.article_pageid, d.hook, d.door_pageid, ac.title, ac.extract, ac.thumbnail_url, ac.source_url
  from public.dig_doors d
  join public.articles_cache ac on ac.lang = d.lang and ac.wikipedia_pageid = d.door_pageid
  where d.lang = p_lang
    and d.article_pageid in (select pageid from tunnel)
  order by d.article_pageid, d.position;
$$;

-- Start cards the signed-in user has not swiped, the ones from their interests first. Row level
-- security already limits both user tables to the caller; the filters keep the query on its index.
create function public.get_dig_cards(p_exclude bigint[], p_limit int, p_lang text default 'en')
returns table (
  wikipedia_pageid bigint,
  title text,
  "extract" text,
  thumbnail_url text,
  source_url text,
  category_id text
)
language sql
volatile
set search_path = ''
as $$
  select ac.wikipedia_pageid, ac.title, ac.extract, ac.thumbnail_url, ac.source_url, topic.category_id
  from public.dig_starts s
  join public.articles_cache ac on ac.lang = s.lang and ac.wikipedia_pageid = s.article_pageid
  cross join lateral (
    select c.id as category_id, coalesce(ui.selected, false) as selected, coalesce(ui.weight, 0.1) as weight
    from unnest(ac.categories) as c (id)
    left join public.user_interests ui on ui.category_id = c.id and ui.user_id = (select auth.uid())
    order by selected desc, weight desc
    limit 1
  ) topic
  where s.lang = p_lang
    and s.article_pageid <> all (p_exclude)
    and not exists (
      select 1 from public.swipes sw
      where sw.user_id = (select auth.uid())
        and sw.article_lang = p_lang
        and sw.article_pageid = s.article_pageid
    )
  -- Chosen interests first; within each half, a random draw that favours the higher weights.
  order by topic.selected desc, power(random(), 1 / greatest(topic.weight, 0.1)) desc
  limit p_limit;
$$;
