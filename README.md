# Exaya

Complete Fullstack AI powered IT Solution for the intersate transportation industry. Built using T3 Stack

<img align="left" alt="light-mode"  src="/public/repo-cover-light.png">

<img align="left" alt="darl-mode"  src="/public/repo-cover-dark.png">

## Exportes (PDF / XLSX)

Los manifiestos, la lista de boletos de un viaje y el cierre del contador se
generan en el servidor (función Netlify `api`, rama `/api/exportes/*`) y se
descargan desde el navegador. Requieren sesión (`Authorization: Bearer …`) y
rol administrador (`ADMIN`/`OWNER`): `401` sin sesión válida, `403` sin rol,
`404` viaje fuera del tenant, `422` rango inválido o mayor a 62 días.

```
GET /api/exportes/viaje/:id/manifiesto.pdf
GET /api/exportes/viaje/:id/manifiesto.xlsx
GET /api/exportes/viaje/:id/boletos.pdf
GET /api/exportes/viaje/:id/boletos.xlsx
GET /api/exportes/periodo.pdf?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
GET /api/exportes/periodo.xlsx?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
```

- El periodo agrupa por **fecha de venta/registro** de cada documento
  (`boletos.fecha_registro`, `encomiendas.fecha_envio`, `gastos_viaje.fecha_gasto`).
- Las ventas cuentan solo `boletos.estado = 'PAGADO'`; las encomiendas
  anuladas se excluyen y las no pagadas se listan sin sumar.
- El desglose de IGV vive en `src/lib/contable/igv.ts` y lo comparten la
  pantalla `/contable` y los archivos.
- Código servidor: `netlify/lib/exportes/` (`db.ts` → `reporte.ts` →
  `pdf.ts` / `xlsx.ts`); cliente: `src/shared/api/exportes/`.
