-- 02 — Add the denormalized email column.
--
-- `email` mirrors auth.users.email so the admin screens, the admin search and the profile
-- password form do not need an admin API round trip per row, and so the database itself
-- rejects duplicate addresses. It is the app's copy: when an email changes in the Supabase
-- dashboard, mirror it here (see the reconciliation query in sql/README.md).
--
-- Re-runnable. Run after 01 — the backfill joins through id_auth.

begin;

-- 1. Column ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name   = 'Usuario'
       and column_name  = 'email'
  ) then
    alter table "Usuario" add column "email" text;
  end if;
end $$;

-- 2. Seed it from the linked auth user (keeps the current addresses working) -----------
update "Usuario" u
   set "email" = a."email"
  from auth.users a
 where a."id" = u."id_auth"
   and u."email" is null;

-- 3. Unique address per Usuario -------------------------------------------------------
-- Fails if two rows resolve to the same address — fix the data, then re-run.
create unique index if not exists "Usuario_email_key" on "Usuario" ("email");

commit;

-- Verify -------------------------------------------------------------------------------
-- select count(*) filter (where "email" is null) as sin_email, count(*) as total from "Usuario";
-- addresses still synthetic, to be replaced in the Supabase dashboard:
-- select u."email" from "Usuario" u where u."email" like '%@auth.exaya.app' order by 1;
