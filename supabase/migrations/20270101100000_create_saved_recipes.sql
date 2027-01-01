create table if not exists public.saved_recipes (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id bigint not null,
  saved_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, recipe_id)
);

alter table public.saved_recipes enable row level security;

drop policy if exists "Users read own saved recipes" on public.saved_recipes;
create policy "Users read own saved recipes"
  on public.saved_recipes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own saved recipes" on public.saved_recipes;
create policy "Users insert own saved recipes"
  on public.saved_recipes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own saved recipes" on public.saved_recipes;
create policy "Users delete own saved recipes"
  on public.saved_recipes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on table public.saved_recipes to authenticated;
grant usage, select on all sequences in schema public to authenticated;
