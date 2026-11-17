// Regla "un escaneo = una llamada". Módulo PURO e inmutable: se prueba con `npm test`.
//
// La cámara dispara onBarcodeScanned varias veces por segundo mientras el QR está en cuadro.
// - Mientras hay un escaneo en curso (bloqueado), todo evento se ignora.
// - Al liberar, el MISMO payload se ignora un rato (el usuario aún apunta al mismo QR).

export type Candado = { bloqueado: boolean; ultimo: { payload: string; hasta: number } | null };

export const CANDADO_LIBRE: Candado = { bloqueado: false, ultimo: null };
export const MS_IGNORAR_MISMO_QR = 3000;

/** Decide si este evento se procesa. Devuelve el candado siguiente (nunca muta el actual). */
export function intentarTomar(c: Candado, payload: string, ahora: number): { tomar: boolean; siguiente: Candado } {
  if (c.bloqueado) return { tomar: false, siguiente: c };
  if (c.ultimo && c.ultimo.payload === payload && ahora < c.ultimo.hasta) return { tomar: false, siguiente: c };
  return { tomar: true, siguiente: { bloqueado: true, ultimo: { payload, hasta: Number.POSITIVE_INFINITY } } };
}

/** Libera el candado; el último payload queda ignorado `ms` milisegundos más. */
export function liberar(c: Candado, ahora: number, ms = MS_IGNORAR_MISMO_QR): Candado {
  return { bloqueado: false, ultimo: c.ultimo ? { ...c.ultimo, hasta: ahora + ms } : null };
}
