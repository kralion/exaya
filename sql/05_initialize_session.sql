-- 05 — initialize_session(): the single source of the app session on the client.
--
-- The browser calls this right after Supabase Auth establishes a session and on
-- every auth event (see src/auth/auth-lifecycle.ts). It identifies the caller with
-- auth.uid(), so no user id is ever trusted from the client.
--
-- SECURITY DEFINER is required: it returns the caller's own profile without
-- depending on the SELECT policy of "Usuario" (owned by the Data API migration).
-- It still exposes nothing but the caller's row, and only the columns the UI needs.
--
-- Returns null when the account has no linked Usuario row or was disabled, which
-- the client maps to "no access".
--
-- Run with the Supabase SQL Editor (or psql "$DIRECT_URL" -f sql/05_initialize_session.sql),
-- then regenerate src/types/public.types.ts so `Functions.initialize_session` exists.

create or replace function public.initialize_session()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
           'id',        u."id",
           'email',     u."email",
           'nombres',   u."nombres",
           'apellidos', u."apellidos",
           'foto',      u."foto",
           'rol',       u."rol",
           'sedeId',    u."sedeId"
         )
    from "Usuario" u
   where u."id_auth" = auth.uid()
     and u."isDeleted" = false;
$$;

-- Anonymous callers have no auth.uid() to resolve, so keep them out entirely.
revoke all on function public.initialize_session() from public, anon;
grant execute on function public.initialize_session() to authenticated;

-- Verify (as a signed-in user, e.g. with the supabase client):
--   select public.initialize_session();
-- Unlinked accounts:
--   select count(*) from "Usuario" where "id_auth" is null;
