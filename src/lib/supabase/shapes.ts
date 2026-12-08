/**
 * Formas de respuesta que la UI ya consume.
 *
 * Los routers tRPC devolvían `{ status, response }` (lecturas) y `{ status, message }`
 * (mutaciones). Se replican tal cual para que migrar un componente sea cambiar el hook
 * y nada más: los `onSuccess` que leen `response.message` o `data.response` siguen
 * funcionando.
 *
 * Cuando el router devolvía el arreglo crudo (por ejemplo `getAllRutas`), la query
 * también lo devuelve crudo: no se envuelve nada que antes no estuviera envuelto.
 */
export const apiOk = <T>(response: T) => ({
  status: "success" as const,
  response,
});

export const apiDone = (message: string) => ({
  status: "success" as const,
  message,
});
