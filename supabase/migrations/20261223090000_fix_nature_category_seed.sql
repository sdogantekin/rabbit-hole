-- Category:Nature on English Wikipedia is now an empty redirect to Category:Natural
-- environment, so wiki-proxy's crawl found no articles for Nature & Wildlife. The redirect
-- target itself is mostly pollution and pesticide articles; Category:Wildlife fits the label
-- and yields ~370 articles with the same crawl (checked 2026-12-23).
-- Keep in sync with constants/interest-categories.ts.
update public.interest_categories
set wikipedia_category_seed = 'Category:Wildlife'
where id = 'nature';
