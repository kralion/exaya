import "dotenv/config";
import { readFileSync } from "node:fs";
import pg from "pg";

const raw = readFileSync("sql/06_rpcs.sql", "utf8");
const fn = raw.slice(
  raw.indexOf("create or replace function"),
  raw.indexOf("commit;")
);
const grant = raw.slice(
  raw.indexOf("revoke all on function"),
  raw.indexOf("commit;")
);

const c = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
await c.query("begin");
try {
  await c.query(fn);
  await c.query(grant);

  const {
    rows: [sede],
  } = await c.query(
    `select id, "contadorBoletos"::int as c from "Sede" order by id limit 1`
  );
  if (!sede) {
    console.log("no hay sedes para probar");
  } else {
    const before = sede.c;
    // simular JWT de usuario autenticado
    await c.query(
      `set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}'`
    );

    await c.query(
      `select public.sede_contador_ajustar($1,'contadorBoletos',1)`,
      [sede.id]
    );
    const {
      rows: [up],
    } = await c.query(
      `select "contadorBoletos"::int c from "Sede" where id=$1`,
      [sede.id]
    );
    console.log(
      `+1: ${before} -> ${up.c}  ${up.c === before + 1 ? "OK" : "MAL"}`
    );

    await c.query(
      `select public.sede_contador_ajustar($1,'contadorBoletos',-1)`,
      [sede.id]
    );
    const {
      rows: [dn],
    } = await c.query(
      `select "contadorBoletos"::int c from "Sede" where id=$1`,
      [sede.id]
    );
    console.log(
      `-1: ${before + 1} -> ${dn.c}  ${dn.c === before ? "OK" : "MAL"}`
    );

    for (const [label, args] of [
      ["delta 999", [sede.id, "contadorBoletos", 999]],
      ["campo invalido", [sede.id, "precio", 1]],
      ["sede inexistente", ["no-existe", "contadorBoletos", 1]],
    ]) {
      try {
        await c.query(`savepoint sp`);
        await c.query(`select public.sede_contador_ajustar($1,$2,$3)`, args);
        console.log(`${label}: NO falló (MAL)`);
      } catch (e) {
        console.log(`${label}: ${e.message.split("\n")[0]} (OK)`);
      } finally {
        await c.query(`rollback to savepoint sp`);
      }
    }
  }
} finally {
  await c.query("rollback");
  const { rows } = await c.query(
    `select count(*)::int n from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='public' and p.proname='sede_contador_ajustar'`
  );
  console.log("funcion persistida (debe ser 0):", rows[0].n);
  await c.end();
}
