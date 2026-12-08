# SQL migration: email + password auth

Manual, ordered SQL for the migration described in
[`docs/email-auth-migration.md`](../docs/email-auth-migration.md).

**Run in order, one file at a time, and stop if a step fails.** Everything runs inside a
transaction; nothing is applied automatically. After `03` the deployed app
cannot log in until the code from the same plan is deployed, so do `01`–`02`, deploy the
code, then `03` (or take a backup and accept a short window).

## Prerequisites

- A backup. In the Supabase dashboard: **Database → Backups → Create backup**, or
  `pg_dump "$DIRECT_URL" -f exaya-before-email-auth.sql`.
- The connection must be the session/direct connection (port 5432), not the transaction
  pooler — DDL behind PgBouncer can fail.
- Run as a role that can touch the `auth` schema. The Supabase **SQL Editor** runs as
  `postgres` and is the simplest option:

  ```bash
  # or from a terminal
  psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f sql/01_link_auth_users.sql
  ```

## Files

| Order | File                         | What it does                                                                                                                                                                                                                            |
| ----- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `01_link_auth_users.sql`     | Adds `Usuario.id_auth`, backfills it from `supabaseUserId`, adds the FK to `auth.users` and its unique index.                                                                                                                           |
| 2     | `02_add_email.sql`           | Adds `Usuario.email`, copies it from `auth.users`, adds the unique index.                                                                                                                                                               |
| 3     | `03_drop_legacy_columns.sql` | Drops `username`, `password`, `supabaseUserId`. **Irreversible** — export these first if you want a rollback path.                                                                                                                      |
| 4     | `04_email_required.sql`      | Optional: makes `email` `NOT NULL` once every row is linked.                                                                                                                                                                            |
| 5     | `05_initialize_session.sql`  | Creates the `initialize_session()` RPC the client uses to load the app session. Run anytime; it only adds a function.                                                                                                                   |
| 6     | `06_rpcs.sql`                | Creates `sede_contador_ajustar()` (seat counters, `SECURITY DEFINER`, ±1 only) and the unique index on `Boleto("viajeId", "asiento")`.                                                                                                  |
| —     | `07_tenants.sql`             | **Propuesta, sin aplicar.** Crea `public.tenants`, agrega `tenantId` a `Sede`/`Usuario`, el helper `current_tenant_id()` para las policies y el RLS de la propia tabla. El resto de tablas queda comentado.                             |
| —     | `08_tenant_rls.sql`          | **Propuesta, sin aplicar.** `tenantId` en las 6 tablas de negocio con `default current_tenant_id()`, únicos por empresa (placa, código de boleto, DNI), una policy `for all` por tabla y `initialize_session()` devolviendo `tenantId`. |
| —     | `09_hardening.sql`           | **Propuesta, sin aplicar.** Cierra dos huecos que RLS no cubre: `sede_contador_ajustar` (SECURITY DEFINER, podía tocar los contadores de otra empresa) y unicidad de `Encomienda.codigoRastreo` por empresa.                            |
| —     | `00_preflight_checks.sql`    | Read-only. Run it **before `01`**; it reads `username`/`supabaseUserId`, so it stops working after `03`.                                                                                                                                |

## After each step

```sql
-- 01
select count(*) filter (where "id_auth" is null) as sin_link, count(*) as total from "Usuario";
-- 02
select count(*) filter (where "email" is null) as sin_email from "Usuario";
select u.id, u."email", a."email" from "Usuario" u join auth.users a on a.id = u."id_auth" where u."email" <> a."email";
-- 03
select column_name from information_schema.columns
 where table_schema = 'public' and table_name = 'Usuario'
   and column_name in ('username', 'password', 'supabaseUserId');  -- must return 0 rows
```

Then regenerate `src/types/public.types.ts` with your own script before touching the
TypeScript in `src/`. It is generated code: commit it, never edit it by hand.

Before running `04` (the only check left once `00` no longer applies):

```sql
select count(*) from "Usuario" where "id_auth" is null;  -- must be 0
select count(*) from "Usuario" where "email"   is null;  -- must be 0
```

## Linking users manually

You create the account in **Authentication → Users** (email + password), then link it:

```sql
update "Usuario"
   set "id_auth" = '<auth-user-uuid>',
       "email"   = '<the-same-email>'   -- only after 02
 where "usuarioDni" = '<dni>';
```

Keep `Usuario.email` equal to `auth.users.email`. If you change the email in the Supabase
dashboard later, mirror it here — the reconciliation query above is the check.
