// Reglas de presentación del garage. Módulo PURO: se prueba con `npm test`.
import type { Telemetria } from '@/features/garage/contrato';

export type Enlace = 'conectando' | 'conectado' | 'reconectando' | 'desconectado' | 'sin_acceso';

/** Fase que ve el usuario en la cabecera del garage. */
export type FasePanel = 'sin_enlace' | 'sin_datos' | 'llave_apagada' | 'seta' | 'paro' | 'falla' | 'activo' | 'standby';

/** Sin telemetría en este tiempo, los números en pantalla ya no son confiables (a 10 Hz llegan 20 mensajes en 2 s). */
export const LIMITE_DATOS_VIEJOS_MS = 2000;

/** Umbrales de la E2 (RF-11). El corte real lo hace el firmware; la app solo avisa. */
export const UMBRAL_ALERTA_C = 45;
export const UMBRAL_CRITICO_C = 70;

/** Centro mecánico de los ejes según el firmware (180°). */
export const CENTRO_GRADOS = 180;

export function fasePanel(t: Telemetria | null, edadMs: number, enlace: Enlace): FasePanel {
  if (enlace !== 'conectado') return 'sin_enlace';
  if (!t || edadMs > LIMITE_DATOS_VIEJOS_MS) return 'sin_datos';
  // Llave apagada: el garage se bloquea (solo se informa). null = firmware viejo, no bloquea.
  if (t.llave === false) return 'llave_apagada';
  // Seta presionada: alarma, por encima de cualquier otro paro.
  if (t.seta === true) return 'seta';
  if (t.paro) return 'paro';
  if (hayFalla(t)) return 'falla';
  return t.activo ? 'activo' : 'standby';
}

export function hayFalla(t: Telemetria): boolean {
  const critica = [t.temperatura.m1, t.temperatura.m2].some((c) => c !== null && c >= UMBRAL_CRITICO_C);
  const sinSensor = t.angulo.m1 === null || t.angulo.m2 === null;
  return critica || sinSensor;
}

export type NivelTemperatura = 'sin_dato' | 'normal' | 'alerta' | 'critico';

export function nivelTemperatura(c: number | null): NivelTemperatura {
  if (c === null) return 'sin_dato';
  if (c >= UMBRAL_CRITICO_C) return 'critico';
  if (c >= UMBRAL_ALERTA_C) return 'alerta';
  return 'normal';
}

/** Inclinación respecto al centro (180° → 0°). */
export function inclinacion(angulo: number | null): number | null {
  return angulo === null ? null : Math.round((angulo - CENTRO_GRADOS) * 10) / 10;
}

/** PWM 0-255 a porcentaje con signo: avance positivo, retroceso negativo. */
export function esfuerzo(avance: number, retroceso: number): number {
  const neto = avance - retroceso;
  return Math.round((neto / 255) * 100);
}

// ───────────────────── Paro remoto: confirmación honesta ─────────────────────

/** Tiempo máximo para ver el paro reflejado en la telemetría antes de avisar. A medir en el laboratorio. */
export const ESPERA_CONFIRMACION_PARO_MS = 3000;

export type EstadoParo = 'libre' | 'enviando' | 'confirmado' | 'sin_confirmar';

/**
 * La app NUNCA da el paro por hecho al tocar el botón: queda "enviando" hasta que la telemetría
 * trae `stop: 1`. Si no llega a tiempo se muestra "sin confirmar" para que el usuario use la seta física.
 */
/** Vibración de la alarma de seta: 600 ms vibra, 400 ms pausa, en bucle mientras siga presionada. */
export const PATRON_ALARMA_SETA = [0, 600, 400] as const;

export function estadoParo(enviadoEn: number | null, paroEnTelemetria: boolean, ahora: number): EstadoParo {
  if (paroEnTelemetria) return 'confirmado';
  if (enviadoEn === null) return 'libre';
  return ahora - enviadoEn > ESPERA_CONFIRMACION_PARO_MS ? 'sin_confirmar' : 'enviando';
}

// ───────────────────────────── Enlace ─────────────────────────────

export const RECONEXION_BASE_MS = 1000;
export const RECONEXION_MAX_MS = 30000;

/** Retroceso exponencial con techo (RF-21). `azar` en [0,1) agrega hasta 20% de variación para no reconectar todos a la vez. */
export function esperaReconexion(intento: number, azar = 0): number {
  const n = Math.max(0, Math.floor(intento));
  const base = Math.min(RECONEXION_BASE_MS * 2 ** n, RECONEXION_MAX_MS);
  return Math.round(base * (1 + 0.2 * Math.min(Math.max(azar, 0), 0.999)));
}

/** Mensajes por segundo en la ventana reciente (RF-14). */
export function mensajesPorSegundo(marcas: readonly number[], ahora: number, ventanaMs = 2000): number {
  const recientes = marcas.filter((m) => m > ahora - ventanaMs && m <= ahora).length;
  return Math.round((recientes / (ventanaMs / 1000)) * 10) / 10;
}

/** Latido: cada cuánto lo manda la app. El tiempo límite lo decide el firmware tras medir (ver docs). */
export const PERIODO_LATIDO_MS = 1000;

// ───────────────────── Pose del chasis en 3D ─────────────────────
// APROXIMACIÓN (a confirmar con Sebas): la desviación de cada encoder respecto a 180° se toma como la
// inclinación del chasis. La relación real manivela → chasis depende de la geometría de las bielas;
// cuando la tengan, basta con cambiar FACTOR_MANIVELA (o reemplazar `aChasis`).

/** Rango mecánico del chasis según la E3 (cabeceo ±15°, alabeo ±18°). */
export const LIMITE_CABECEO = 15;
export const LIMITE_ALABEO = 18;
export const FACTOR_MANIVELA = 1;
/** Paso de redondeo: evita mandar al WebView cambios invisibles (y menos mensajes por el puente). */
export const PASO_GRADOS = 0.5;

export type Pose = { cabeceo: number; alabeo: number };

const acotar = (v: number, lim: number) => Math.min(lim, Math.max(-lim, v));
const redondear = (v: number) => Math.round(v / PASO_GRADOS) * PASO_GRADOS + 0; // + 0 quita el -0

function aChasis(desviacion: number | null, limite: number): number {
  return desviacion === null ? 0 : redondear(acotar(desviacion * FACTOR_MANIVELA, limite));
}

/** Motor 1 = cabeceo (pitch) y Motor 2 = alabeo (roll), como en la E1. Sin dato, el chasis queda nivelado. */
export function poseChasis(t: Telemetria | null): Pose {
  if (!t) return { cabeceo: 0, alabeo: 0 };
  return { cabeceo: aChasis(inclinacion(t.angulo.m1), LIMITE_CABECEO), alabeo: aChasis(inclinacion(t.angulo.m2), LIMITE_ALABEO) };
}
