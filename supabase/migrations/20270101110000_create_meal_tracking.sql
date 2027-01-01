create table if not exists public.daily_calorie_goals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  calories integer not null check (calories between 1 and 10000),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.daily_calorie_goals enable row level security;

drop policy if exists "Users read own calorie goal" on public.daily_calorie_goals;
create policy "Users read own calorie goal"
  on public.daily_calorie_goals for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own calorie goal" on public.daily_calorie_goals;
create policy "Users insert own calorie goal"
  on public.daily_calorie_goals for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own calorie goal" on public.daily_calorie_goals;
create policy "Users update own calorie goal"
  on public.daily_calorie_goals for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_date date not null,
  name text not null,
  calories integer not null check (calories between 0 and 10000),
  recipe_id bigint,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists meal_entries_user_date_idx
  on public.meal_entries(user_id, meal_date);

alter table public.meal_entries enable row level security;

drop policy if exists "Users read own meals" on public.meal_entries;
create policy "Users read own meals"
  on public.meal_entries for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own meals" on public.meal_entries;
create policy "Users insert own meals"
  on public.meal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own meals" on public.meal_entries;
create policy "Users update own meals"
  on public.meal_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own meals" on public.meal_entries;
create policy "Users delete own meals"
  on public.meal_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on table public.daily_calorie_goals to authenticated;
grant select, insert, update, delete on table public.meal_entries to authenticated;
notify pgrst, 'reload schema';
