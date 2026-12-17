-- =====================================================================
-- Révision E4 : synchronisation facultative de la progression
-- À exécuter une fois dans Supabase : SQL Editor → New query → coller → Run.
-- On ne stocke que l'identifiant du compte et la progression (JSON).
-- =====================================================================

-- 1. Table : une ligne par compte, rien d'autre
create table if not exists public.progress (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  -- format attendu (validé aussi côté appli)
  constraint progress_data_format check (
    jsonb_typeof(data) = 'object'
    and data ->> 'app' = 'btsE4rev'
    and data ->> 'v' = '2'
    and jsonb_typeof(data -> 'state') = 'object'
    and jsonb_typeof(data -> 'meta') = 'object'
  ),
  -- taille maximale : 512 Ko
  constraint progress_data_size check (octet_length(data::text) <= 524288)
);

-- 2. Row Level Security : chacun ne voit et ne touche QUE sa ligne
alter table public.progress enable row level security;
alter table public.progress force row level security;

revoke all on table public.progress from public;
revoke all on table public.progress from anon;
grant select, insert, update, delete on table public.progress to authenticated;

drop policy if exists "progress_select_own" on public.progress;
drop policy if exists "progress_insert_own" on public.progress;
drop policy if exists "progress_update_own" on public.progress;
drop policy if exists "progress_delete_own" on public.progress;

create policy "progress_select_own" on public.progress
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "progress_insert_own" on public.progress
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "progress_update_own" on public.progress
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "progress_delete_own" on public.progress
  for delete to authenticated
  using ( (select auth.uid()) = user_id );

-- 3. Date de mise à jour tenue par la base (l'appli ne peut pas la falsifier)
create or replace function public.progress_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch
  before insert or update on public.progress
  for each row execute function public.progress_touch();

-- 4. « Supprimer mon compte et mes données » : suppression réelle côté serveur.
--    security definer pour pouvoir effacer le compte dans auth.users, mais UNIQUEMENT
--    celui de la personne connectée (auth.uid()), jamais un autre.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'non connecté' using errcode = '42501';
  end if;
  delete from public.progress where user_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.delete_my_account() from public;
revoke execute on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------
-- Maintien en activité (offre gratuite : pause après ~7 jours sans requête)
-- Appelée deux fois par jour par .github/workflows/keepalive.yml via
-- POST /rest/v1/rpc/keepalive avec la clé publique. Ne lit ni n'écrit
-- AUCUNE donnée : renvoie seulement l'heure du serveur.
-- SECURITY INVOKER (droits de l'appelant, ici anon) et search_path vide.
-- ---------------------------------------------------------------------
create or replace function public.keepalive()
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$ select pg_catalog.now() $$;

revoke execute on function public.keepalive() from public;
grant execute on function public.keepalive() to anon;
