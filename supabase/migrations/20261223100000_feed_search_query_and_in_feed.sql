-- Better feed candidates (design.md §3): wiki-proxy searches with a curated query per topic
-- instead of walking the category tree. Keep in sync with constants/interest-categories.ts.
-- wikipedia_category_seed stays so the previous wiki-proxy version can still be redeployed.
alter table public.interest_categories add column search_query text;

update public.interest_categories c
set search_query = q.search_query
from (values
  ('science', 'articletopic:physics|chemistry|biology|mathematics hastemplate:"Good article"'),
  ('history', 'articletopic:history -articletopic:biography hastemplate:"Good article"'),
  ('arts-literature', 'articletopic:visual-arts|literature|architecture hastemplate:"Good article"'),
  ('technology', 'articletopic:technology|computing|engineering hastemplate:"Good article"'),
  ('space', 'articletopic:space hastemplate:"Good article"'),
  ('nature', 'articletopic:biology hastemplate:"Good article"'),
  ('geography', 'articletopic:geographical hastemplate:"Good article"'),
  ('philosophy', 'incategory:"Concepts in ethics|Concepts in metaphysics|Concepts in epistemology|Thought experiments|Paradoxes|Philosophical theories|Ancient Greek philosophers|20th-century German philosophers|Stoicism|Existentialism|Philosophical concepts|Ancient Greek ethicists"'),
  ('anthropology', 'incategory:"Cultural anthropology|Rites of passage|Human evolution|Archaeological cultures|Death customs|Traditions"'),
  ('mythology', 'incategory:"Greek mythology|Norse gods|Greek legendary creatures|Dragons|Egyptian gods|Greek goddesses|Legendary creatures|Mythological hybrids"'),
  ('urban-legends', 'incategory:"Urban legends|American urban legends|Cryptids|Creepypastas|Japanese urban legends|Legendary treasures|Ghosts|Hoaxes in the United States|Sea monsters|Hominid cryptids"'),
  ('music', 'articletopic:music hastemplate:"Good article"'),
  ('sports', 'articletopic:sports hastemplate:"Good article"'),
  ('film-television', 'incategory:"Best Picture Academy Award winners|Film genres|Films in the public domain|Filmmaking|Cinematic techniques|Special effects|Film and video terminology|History of film|Animation techniques|Articles containing video clips" articletopic:films'),
  ('science-fiction', 'incategory:"Science fiction themes|Fiction about time travel|Cyberpunk|Fictional technology|Space opera|Hugo Award for Best Novel-winning works|Science fiction genres"'),
  ('pop-culture', 'incategory:"Internet memes|Fads and trends|1980s fads and trends|1990s fads and trends|2010s fads and trends|1980s toys|1990s toys|Fashion accessories|Subcultures|Board games|Cosplay|Musical subcultures|Construction toys|Fan conventions|Home video game consoles"'),
  ('food-drink', 'articletopic:food-and-drink hastemplate:"Good article"'),
  ('health-medicine', 'articletopic:medicine-and-health hastemplate:"Good article"')
) as q(id, search_query)
where c.id = q.id;

alter table public.interest_categories alter column search_query set not null;

-- True once an article has passed wiki-proxy's feed filters. Older rows stay in the table,
-- untouched: saved articles, quizzes and badges read them. get_unseen_articles_for_category
-- starts filtering on this in a later migration, after every topic has a filled pool.
alter table public.articles_cache add column in_feed boolean not null default false;
