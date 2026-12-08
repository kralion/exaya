-- 03 — Drop the legacy credential columns.  IRREVERSIBLE.
--
-- Run this only when the email/password code from docs/email-auth-migration.md is ready to
-- deploy: the currently deployed app still reads "username" and selects "password".
--
-- Export first if you want a rollback path:
--   \copy (select "id", "username", "password" from "Usuario") to 'usuarios-legacy.csv' csv header
--
-- Re-runnable.

begin;

-- Supabase Auth is now the only credential store; the identifier is the email.
alter table "Usuario" drop column if exists "username";
alter table "Usuario" drop column if exists "password";

-- Replaced by id_auth (its unique index is dropped with the column).
alter table "Usuario" drop column if exists "supabaseUserId";

commit;

-- Verify -------------------------------------------------------------------------------
-- select column_name from information_schema.columns
--  where table_schema = 'public' and table_name = 'Usuario'
--    and column_name in ('username', 'password', 'supabaseUserId');   -- must return 0 rows
