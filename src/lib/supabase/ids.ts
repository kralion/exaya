import { nanoid } from "nanoid";

/**
 * Ids de las filas nuevas.
 *
 * Las tablas se crearon con Prisma y **ninguna tiene `DEFAULT` en el `id`** (era
 * `@default(cuid())`, o sea que el id lo generaba el ORM en el cliente). Con la Data API
 * el id lo sigue generando el cliente: sin esto, cada `insert` falla con
 * `null value in column "id"`.
 *
 * `nanoid` ya era dependencia del proyecto, así que el formato es el mismo que antes.
 */
export const newId = (): string => nanoid();
