-- 00 — Preflight checks (read-only). Run before 01.
-- Nothing here modifies data; review every result before applying the next file.
-- It reads "username" and "supabaseUserId", so it stops working after 03; the two small
-- checks that matter before 04 are in sql/README.md.

-- 1. How many users exist, and how many are not linked to a Supabase identity yet.
select count(*)                                               as total_usuarios,
       count(*) filter (where "supabaseUserId" is null)       as sin_link,
       count(*) filter (where "supabaseUserId" is not null)   as con_link
  from "Usuario";

-- 2. Rows whose id_auth (here: supabaseUserId) points at an auth user that no longer exists.
select u."id", u."username", u."supabaseUserId"
  from "Usuario" u
  left join auth.users a on a."id"::text = u."supabaseUserId"
 where u."supabaseUserId" is not null
   and a."id" is null;

-- 3. Two Usuario rows claiming the same auth user (would break the unique index in 01).
select u."supabaseUserId", count(*)
  from "Usuario" u
 where u."supabaseUserId" is not null
 group by 1
having count(*) > 1;

-- 4. Emails that would collide once 02 copies them over (should be empty).
select a."email", count(*)
  from "Usuario" u
  join auth.users a on a."id"::text = u."supabaseUserId"
 group by 1
having count(*) > 1;

-- 5. Accounts still using a synthetic address: these cannot log in with email until the
--    real address replaces it in the Supabase dashboard.
select u."username", a."email"
  from "Usuario" u
  join auth.users a on a."id"::text = u."supabaseUserId"
 where a."email" like '%@auth.exaya.app'
 order by u."username";

-- 6. Business records that would block deleting a user (sanity check for the FK cascade).
select 'boletos' as tabla, u."id", u."username", count(b."id")
  from "Usuario" u
  join "Boleto" b on b."usuarioId" = u."id"
 group by 1, 2, 3
union all
select 'encomiendas', u."id", u."username", count(e."id")
  from "Usuario" u
  join "Encomienda" e on e."usuarioId" = u."id"
 group by 1, 2, 3
order by 1, 4 desc;
