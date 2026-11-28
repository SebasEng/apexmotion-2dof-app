// Contrato MQTT v1 entre la app y el ESP32 del simulador 2DOF. Módulo PURO (solo zod): se prueba con `npm test`.
//
// Regla de compatibilidad: la app habla el idioma del firmware v3 donde ya existe
// (`stop`, `sw`, `mode: "color" | "rpm"`, `r`, `g`, `b`, `brightness`) y agrega campos nuevos
// que el firmware v3 ignora sin romperse (ArduinoJson solo lee las llaves que busca).
// Lo que el firmware todavía no entiende (modo de carrera, efecto y velocidad de LEDs, latido)
// está documentado en docs/cambios-firmware.md para que Sebas lo implemente.
import { z } from 'zod';

export const VERSION_CONTRATO = 1;

/** Sufijos de tópico. El prefijo de cada cabina viene de Supabase (`garage_sesion`). */
export const SUFIJOS = {
  telemetria: 'telemetry', // ESP32 → app, QoS 0, 10 Hz
  estado: 'status', // ESP32 → app, retenido, "online" / "offline" (última voluntad)
  comando: 'cmd', // app → ESP32, QoS 1: paro, reanudar, habilitar, standby
  led: 'led', // app → ESP32, QoS 1
  modo: 'mode', // app → ESP32, QoS 1 (NUEVO: requiere firmware)
  latido: 'hb', // app → ESP32, QoS 0 (NUEVO: requiere firmware)
  ack: 'ack', // ESP32 → app, QoS 1 (NUEVO: opcional)
} as const;

export type Sufijo = keyof typeof SUFIJOS;
export type Topicos = Record<Sufijo, string>;

const PATRON_PREFIJO = /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+){0,5}$/;

/** Tópicos de una cabina. Rechaza comodines (#, +) y prefijos raros: nunca se suscribe a más de una cabina. */
export function topicosDe(prefijo: string): Topicos {
  if (!PATRON_PREFIJO.test(prefijo) || prefijo.length > 80) throw new Error('prefijo MQTT inválido');
  const t = {} as Topicos;
  for (const clave of Object.keys(SUFIJOS) as Sufijo[]) t[clave] = `${prefijo}/${SUFIJOS[clave]}`;
  return t;
}

// ───────────────────────── Telemetría (ESP32 → app) ─────────────────────────

/** El firmware manda 0/1; se aceptan también booleanos. */
const Bit = z.union([z.literal(0), z.literal(1), z.boolean()]).transform((v) => v === true || v === 1);
const Num = z.number().finite();
const NumONulo = Num.nullable().optional();
const Pwm = z.number().int().min(0).max(255);

const TelemetriaCruda = z.object({
  v: z.number().int().optional(),
  seq: z.number().int().nonnegative().optional(),
  active: z.union([z.boolean(), z.literal(0), z.literal(1)]).optional(),
  sw: Bit.optional(),
  stop: Bit.optional(),
  vmot: Bit.optional(),
  fan: Bit.optional(),
  en: Bit.optional(),
  s1: NumONulo,
  s2: NumONulo,
  t1: NumONulo,
  t2: NumONulo,
  rpm: Num.min(0).max(20000).optional(),
  // Firmware v3: PWM y consignas anidados.
  pwm: z.object({ m1r: Pwm, m1l: Pwm, m2r: Pwm, m2l: Pwm }).partial().optional(),
  tgt: z.object({ t1: NumONulo, t2: NumONulo }).partial().optional(),
  // E1: PWM plano. Se acepta por compatibilidad con el dashboard web.
  m1r: Pwm.optional(),
  m1l: Pwm.optional(),
  m2r: Pwm.optional(),
  m2l: Pwm.optional(),
  // NUEVO (cuando el firmware lo publique): modo aplicado y paros separados.
  mode: z.string().max(12).optional(),
  stop_f: Bit.optional(),
  stop_s: Bit.optional(),
  // NUEVO (2026-11-28): estado físico por separado. `seta` = presionada ahora (pin 23);
  // `llave` = llave de encendido / switch del pin 15 cerrada. Sin ellos (firmware viejo) quedan en null.
  seta: Bit.optional(),
  llave: Bit.optional(),
});

export type Telemetria = {
  seq: number | null;
  activo: boolean;
  habilitadoSoftware: boolean;
  paro: boolean;
  paroFisico: boolean | null;
  /** Seta presionada ahora mismo. null = el firmware no lo reporta. */
  seta: boolean | null;
  /** Llave de encendido cerrada. null = el firmware no lo reporta (no se bloquea nada). */
  llave: boolean | null;
  tensionMotores: boolean;
  ventilador: boolean;
  angulo: { m1: number | null; m2: number | null };
  consigna: { m1: number | null; m2: number | null };
  temperatura: { m1: number | null; m2: number | null };
  pwm: { m1Avance: number; m1Retroceso: number; m2Avance: number; m2Retroceso: number };
  rpm: number | null;
  modo: string | null;
};

const LARGO_MAXIMO_MENSAJE = 2048;

/** Convierte un mensaje crudo del broker en telemetría. Cualquier cosa rara devuelve null y se descarta sin tumbar la app. */
export function interpretarTelemetria(texto: string): Telemetria | null {
  if (typeof texto !== 'string' || texto.length === 0 || texto.length > LARGO_MAXIMO_MENSAJE) return null;
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    return null;
  }
  const r = TelemetriaCruda.safeParse(json);
  if (!r.success) return null;
  const d = r.data;
  if (d.v !== undefined && d.v > VERSION_CONTRATO) return null; // versión futura: no adivinar
  const paro = d.stop ?? false;
  const sw = d.sw ?? false;
  return {
    seq: d.seq ?? null,
    activo: typeof d.active === 'boolean' ? d.active : d.active === 1 ? true : sw && !paro,
    habilitadoSoftware: sw,
    paro,
    paroFisico: d.stop_f ?? null,
    seta: d.seta ?? null,
    llave: d.llave ?? null,
    tensionMotores: d.vmot ?? false,
    ventilador: d.fan ?? false,
    angulo: { m1: d.s1 ?? null, m2: d.s2 ?? null },
    consigna: { m1: d.tgt?.t1 ?? null, m2: d.tgt?.t2 ?? null },
    temperatura: { m1: d.t1 ?? null, m2: d.t2 ?? null },
    pwm: {
      m1Avance: d.pwm?.m1r ?? d.m1r ?? 0,
      m1Retroceso: d.pwm?.m1l ?? d.m1l ?? 0,
      m2Avance: d.pwm?.m2r ?? d.m2r ?? 0,
      m2Retroceso: d.pwm?.m2l ?? d.m2l ?? 0,
    },
    rpm: d.rpm ?? null,
    modo: d.mode ?? null,
  };
}

/** Mensaje retenido de última voluntad. */
export function interpretarEstadoEnlace(texto: string): 'online' | 'offline' | null {
  const t = typeof texto === 'string' ? texto.trim().toLowerCase() : '';
  return t === 'online' || t === 'offline' ? t : null;
}

const AckCrudo = z.object({ seq: z.number().int().nonnegative(), ok: z.boolean(), reason: z.string().max(80).optional() });
export type Ack = z.infer<typeof AckCrudo>;

export function interpretarAck(texto: string): Ack | null {
  if (typeof texto !== 'string' || texto.length > 256) return null;
  try {
    const r = AckCrudo.safeParse(JSON.parse(texto));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

// ───────────────────────── Comandos (app → ESP32) ─────────────────────────

export type Mensaje = { sufijo: Sufijo; cuerpo: Record<string, unknown>; qos: 0 | 1; retener: boolean };

type Meta = { seq: number; ts: number };
const meta = (m: Meta) => ({ v: VERSION_CONTRATO, seq: m.seq, ts: m.ts });

/** Paro remoto: el firmware v3 ya lo entiende (`stop: 1` → paroSoftware). */
export const paro = (m: Meta): Mensaje => ({ sufijo: 'comando', cuerpo: { stop: 1, ...meta(m) }, qos: 1, retener: false });
/** Quitar el paro remoto. La app lo pide con una acción explícita (mantener presionado). */
export const reanudar = (m: Meta): Mensaje => ({ sufijo: 'comando', cuerpo: { stop: 0, ...meta(m) }, qos: 1, retener: false });
/** Habilitar por software (`sw: 1`). No se retiene: al reconectar nunca se re-habilita solo. */
export const habilitar = (m: Meta): Mensaje => ({ sufijo: 'comando', cuerpo: { sw: 1, ...meta(m) }, qos: 1, retener: false });
export const standby = (m: Meta): Mensaje => ({ sufijo: 'comando', cuerpo: { sw: 0, ...meta(m) }, qos: 1, retener: false });

export const EFECTOS_LED = ['fijo', 'respirar', 'barrido', 'arcoiris'] as const;
export type EfectoLed = (typeof EFECTOS_LED)[number];

export const LIMITES_LED = { brilloMin: 0, brilloMax: 255, velocidadMin: 1, velocidadMax: 10 } as const;

const EsquemaConfigLed = z.object({
  modo: z.enum(['color', 'tacometro']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  brillo: z.number().int().min(LIMITES_LED.brilloMin).max(LIMITES_LED.brilloMax),
  efecto: z.enum(EFECTOS_LED),
  velocidad: z.number().int().min(LIMITES_LED.velocidadMin).max(LIMITES_LED.velocidadMax),
});
export type ConfigLed = z.infer<typeof EsquemaConfigLed>;

export function hexARgb(hex: string): { r: number; g: number; b: number } {
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/**
 * LEDs. `mode`, `r`, `g`, `b` y `brightness` son los del firmware v3.
 * `effect` y `speed` son NUEVOS: el firmware v3 los ignora hasta que Sebas los implemente.
 * Se retiene para que la cabina recupere su última configuración al reiniciar.
 */
export function led(config: ConfigLed, m: Meta): Mensaje {
  const c = EsquemaConfigLed.parse(config);
  const { r, g, b } = hexARgb(c.color);
  return {
    sufijo: 'led',
    cuerpo: { mode: c.modo === 'tacometro' ? 'rpm' : 'color', r, g, b, brightness: c.brillo, effect: c.efecto, speed: c.velocidad, ...meta(m) },
    qos: 1,
    retener: true,
  };
}

const IdModo = z.string().regex(/^[A-Z0-9_]{2,12}$/);

/** Modo de carrera (NUEVO). La app solo manda el identificador; las ganancias PID viven en el firmware. */
export function modoCarrera(id: string, disponibles: readonly string[], m: Meta): Mensaje {
  const valor = IdModo.parse(id);
  if (!disponibles.includes(valor)) throw new Error(`el modo ${valor} no está disponible`);
  return { sufijo: 'modo', cuerpo: { mode: valor, ...meta(m) }, qos: 1, retener: false };
}

/** Latido de la app (NUEVO). El firmware entra a estado seguro si deja de llegar (ver docs/cambios-firmware.md). */
export const latido = (m: Meta): Mensaje => ({ sufijo: 'latido', cuerpo: { seq: m.seq, ts: m.ts }, qos: 0, retener: false });
