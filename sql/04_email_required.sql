-- 04 — Optional: make the email mandatory.
--
-- Only run this when every Usuario row is linked to an auth user, i.e. these two queries
-- return 0 rows:
--
--   select count(*) from "Usuario" where "id_auth" is null;
--   select count(*) from "Usuario" where "email"   is null;
--
-- Until then the column stays nullable and unlinked accounts simply cannot sign in
-- (getAppSession returns null for them).

begin;

alter table "Usuario" alter column "email" set not null;

commit;

-- Rollback -----------------------------------------------------------------------------
-- alter table "Usuario" alter column "email" drop not null;
