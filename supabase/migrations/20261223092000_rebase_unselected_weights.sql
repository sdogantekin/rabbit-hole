-- One-off companion to 20261223091000: rows for unselected categories were created from a
-- 1.0 base, new ones start at the 0.1 floor. Shift existing ones down by that 0.9 difference
-- so the signal earned by swiping is kept. Rows already reset to the floor stay there.
-- Rows older than 20260919140000 were all backfilled as selected = true, so any of those
-- that were really swipe-derived can't be told apart and are left alone.
update public.user_interests
set weight = greatest(0.1::real, weight - 0.9::real)
where selected = false;
