-- Dig (design.md §7): who made each article's photo and under which licence, for the shared picture
-- of a trail. From Wikimedia's imageinfo/extmetadata.
create table public.dig_photos (
  lang text not null default 'en',
  article_pageid bigint not null,
  -- The credit belongs to this file. If the article's picture changes, the app stops using it.
  file_name text not null,
  file_page_url text not null,
  author text,
  license text,
  license_url text,
  -- False when the details are missing or the licence is not a free one.
  is_shareable boolean not null,
  -- False for public domain and CC0.
  needs_credit boolean not null,
  primary key (lang, article_pageid),
  foreign key (lang, article_pageid) references public.articles_cache (lang, wikipedia_pageid),
  check (not (is_shareable and needs_credit) or (author is not null and license is not null))
);

alter table public.dig_photos enable row level security;

create policy "dig photos are public read"
  on public.dig_photos for select
  to anon, authenticated
  using (true);
-- No insert/update/delete policy: only migrations write here.
