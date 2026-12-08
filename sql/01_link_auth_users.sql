-- 01 — Link Usuario rows to Supabase Auth through id_auth.
--
-- Adds the column, backfills it from the legacy supabaseUserId link (so nobody loses
-- access), then enforces a real FK into the Supabase-owned auth schema plus a unique
-- index. Prisma cannot declare a relation into `auth`, so this constraint lives only here.
--
-- Re-runnable: every step is guarded.
-- Prerequisite: 00_preflight_checks.sql reviewed, backup taken.

begin;

-- 1. Column ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name   = 'Usuario'
       and column_name  = 'id_auth'
  ) then
    alter table "Usuario" add column "id_auth" uuid;
  end if;
end $$;

-- 2. Backfill from the previous link --------------------------------------------------
-- supabaseUserId is text; the cast fails loudly (and rolls everything back) if a value is
-- not a valid uuid, which means that row was never a real Supabase identity.
update "Usuario"
   set "id_auth" = "supabaseUserId"::uuid
 where "id_auth" is null
   and "supabaseUserId" is not null;

-- 3. Foreign key to auth.users --------------------------------------------------------
-- id_auth is uuid because auth.users.id is uuid.
-- ON DELETE CASCADE: removing an auth user removes the Usuario row. The application
-- still refuses to delete users that have tickets or parcels.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'Usuario_id_auth_fkey'
  ) then
    alter table "Usuario"
      add constraint "Usuario_id_auth_fkey"
      foreign key ("id_auth")
      references auth.users ("id")
      on delete cascade
      on update no action;
  end if;
end $$;

-- 4. One Supabase identity per Usuario (NULLs are allowed and not compared) -----------
create unique index if not exists "Usuario_id_auth_key" on "Usuario" ("id_auth");

commit;

-- Verify -------------------------------------------------------------------------------
-- select count(*) filter (where "id_auth" is null) as sin_link, count(*) as total from "Usuario";
-- select conname, pg_get_constraintdef(oid) from pg_constraint where conname = 'Usuario_id_auth_fkey';
