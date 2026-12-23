-- A category the user never picked used to start at 1.0 + delta on its first swipe, so even
-- a skip (0.95) put it level with the categories they chose in onboarding (1.0). It now
-- starts from the floor instead, the same weight saveUserInterests gives an unselected one.
-- Rows for picked categories are inserted at 1.0 by saveUserInterests, so they only ever hit
-- the update branch, which is unchanged. Existing rows are not touched here.
create or replace function public.apply_interest_weight_delta(
  p_user_id uuid,
  p_category_id text,
  p_delta real,
  p_floor real,
  p_cap real
)
returns void
language sql
as $$
  insert into public.user_interests (user_id, category_id, weight)
  values (p_user_id, p_category_id, greatest(p_floor, least(p_cap, p_floor + p_delta)))
  on conflict (user_id, category_id)
  do update set weight = greatest(p_floor, least(p_cap, public.user_interests.weight + p_delta));
$$;
