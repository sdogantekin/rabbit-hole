-- An interest the user picked keeps a weight of at least 0.5, however often its cards are
-- skipped, so it stays clearly ahead of the ones they never picked (which still go down to
-- the 0.1 floor that score-swipe passes in).
--
-- A trigger rather than a change to apply_interest_weight_delta, because the app also writes
-- this table directly: 1.0.0 selects an interest by setting only `selected`, leaving a
-- swipe-derived weight of 0.1 in place. Unselecting sets `selected` to false in the same
-- update, so the floor no longer applies to that row.
create function public.enforce_selected_interest_floor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.weight := greatest(new.weight, 0.5);
  return new;
end;
$$;

create trigger user_interests_selected_floor
  before insert or update on public.user_interests
  for each row
  when (new.selected and new.weight < 0.5)
  execute function public.enforce_selected_interest_floor();

update public.user_interests
set weight = 0.5
where selected and weight < 0.5;
