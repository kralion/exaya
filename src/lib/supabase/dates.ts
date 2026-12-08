import dayjs from "dayjs";

/**
 * Fechas sin zona horaria.
 *
 * Las columnas (`salida`, `fechaEnvio`, `fechaRegistro`) son `timestamp without time
 * zone`, y la aplicación siempre guardó **hora de pared** de Lima: el formulario hacía
 * `new Date("YYYY-MM-DD HH:mm:ss")` y Prisma escribía ese mismo valor.
 *
 * Por eso al escribir nunca se usa `toISOString()` (añadiría el offset y movería el
 * viaje 5 horas); y al leer, el string que devuelve PostgREST (`2025-05-24T01:30:00`,
 * sin `Z`) ya es esa misma hora de pared.
 */
export const toWallClock = (value: Date | string): string =>
  dayjs(value).format("YYYY-MM-DDTHH:mm:ss");

/** Para comparar contra una columna `timestamp` sin pasar por UTC. */
export const wallClockDay = (value: string): dayjs.Dayjs => dayjs(value);
