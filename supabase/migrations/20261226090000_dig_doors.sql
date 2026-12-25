-- Dig (design.md §7): three "doors" per article, each leading to a related article.
-- Doors are generated and hand-checked outside the app. Clients only read them.
create table public.dig_doors (
  lang text not null default 'en',
  article_pageid bigint not null,
  -- Order on screen. The third door is the most surprising one and gets its own colour.
  position smallint not null check (position between 1 and 3),
  door_pageid bigint not null,
  -- The sentence shown on the door, written only from the article's own text.
  hook text not null,
  primary key (lang, article_pageid, position),
  unique (lang, article_pageid, door_pageid),
  check (article_pageid <> door_pageid),
  constraint dig_doors_article_fkey
    foreign key (lang, article_pageid) references public.articles_cache (lang, wikipedia_pageid),
  constraint dig_doors_door_fkey
    foreign key (lang, door_pageid) references public.articles_cache (lang, wikipedia_pageid)
);

alter table public.dig_doors enable row level security;

create policy "dig doors are public read"
  on public.dig_doors for select
  to anon, authenticated
  using (true);
-- No insert/update/delete policy: only migrations write here.
