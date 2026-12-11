/**
 * IGV y dinero: una sola fuente de verdad para la pantalla y el archivo del
 * contador. Los precios son enteros en PEN.
 *
 * Se conserva la fórmula que ya usaba la pantalla `/contable`:
 * `igv = total × 0.18`, `base = total − igv`. Ojo: si el precio es IGV-inclusivo,
 * el desglose correcto sería `total × 18/118`; cambiarlo mueve los números de la
 * pantalla, así que queda como decisión contable explícita (ver PROPOSED-EXPORTS.md).
 */
export const IGV_RATE = 0.18;

/** Desglosa un total en base imponible e IGV. */
export function splitIgv(total: number) {
  const igv = Math.round(total * IGV_RATE);
  const base = total - igv;
  return { base, igv, total };
}

/** Formato de moneda PEN con separadores peruanos. */
export function formatoMoneda(total: number): string {
  return total.toLocaleString("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}
