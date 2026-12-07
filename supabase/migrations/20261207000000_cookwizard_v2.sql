create schema cookwizard_private;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  bio text not null default '' check (char_length(bio) <= 280),
  first_name text check (char_length(first_name) between 1 and 80),
  last_name text check (char_length(last_name) <= 80),
  username text unique check (char_length(btrim(username)) between 1 and 80)
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 150),
  description text not null check (char_length(btrim(description)) between 1 and 1600),
  ingredients text[] not null check (
    cardinality(ingredients) between 1 and 40
    and array_ndims(ingredients) = 1
    and array_position(ingredients, null) is null
    and char_length(array_to_string(ingredients, '')) <= 14000
  ),
  steps text[] not null check (
    cardinality(steps) between 1 and 30
    and array_ndims(steps) = 1
    and array_position(steps, null) is null
    and char_length(array_to_string(steps, '')) <= 25500
  ),
  created_at timestamptz not null default now()
);

create index recipes_author_created_idx on public.recipes (author_id, created_at desc, id desc);

alter table public.profiles enable row level security;
alter table public.recipes enable row level security;

revoke all on public.profiles, public.recipes from public, anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, delete on public.recipes to authenticated;
grant insert (id, title, description, ingredients, steps) on public.recipes to authenticated;

create policy profiles_read_own on public.profiles for select to authenticated
  using ((select auth.uid()) = id and (select auth.jwt()->'app_metadata'->>'provider') = 'google');
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id and (select auth.jwt()->'app_metadata'->>'provider') = 'google');
create policy profiles_update_own on public.profiles for update to authenticated
  using ((select auth.uid()) = id and (select auth.jwt()->'app_metadata'->>'provider') = 'google')
  with check ((select auth.uid()) = id and (select auth.jwt()->'app_metadata'->>'provider') = 'google');

create policy recipes_read_own on public.recipes for select to authenticated
  using ((select auth.uid()) = author_id and (select auth.jwt()->'app_metadata'->>'provider') = 'google');
create policy recipes_insert_own on public.recipes for insert to authenticated
  with check ((select auth.uid()) = author_id and (select auth.jwt()->'app_metadata'->>'provider') = 'google');
create policy recipes_delete_own on public.recipes for delete to authenticated
  using ((select auth.uid()) = author_id and (select auth.jwt()->'app_metadata'->>'provider') = 'google');

create table cookwizard_private.recipe_generation_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  request_count integer not null check (request_count between 1 and 10)
);

alter table cookwizard_private.recipe_generation_limits enable row level security;
revoke all on schema cookwizard_private from public, anon, authenticated;
revoke all on cookwizard_private.recipe_generation_limits from public, anon, authenticated;

-- Accounts receive ten generation attempts per UTC hour across all app instances.
-- The atomic upsert keeps retries and simultaneous requests in the same quota.
-- Return 0 when allowed or the retry delay in seconds when the window is full.
create function public.consume_recipe_generation()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  window_hour timestamptz := date_trunc('hour', statement_timestamp(), 'UTC');
begin
  if caller is null or (auth.jwt()->'app_metadata'->>'provider') is distinct from 'google' then
    raise exception 'Google authentication required' using errcode = '42501';
  end if;

  insert into cookwizard_private.recipe_generation_limits as limits (user_id, window_start, request_count)
  values (caller, window_hour, 1)
  on conflict (user_id) do update
  set window_start = excluded.window_start,
      request_count = case
        when limits.window_start < excluded.window_start then 1
        else limits.request_count + 1
      end
  where limits.window_start < excluded.window_start
     or (limits.window_start = excluded.window_start and limits.request_count < 10);

  if found then
    return 0;
  end if;

  return greatest(1, ceil(extract(epoch from window_hour + interval '1 hour' - clock_timestamp()))::integer);
end;
$$;

revoke execute on function public.consume_recipe_generation() from public, anon, authenticated;
grant execute on function public.consume_recipe_generation() to authenticated;
