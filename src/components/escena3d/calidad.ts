// Calidad adaptativa según los FPS que reporta la escena. Módulo PURO: se prueba con `npm test`.
import type { Calidad } from './tipos';

export const FPS_OBJETIVO = 30;
const LECTURAS_BAJAS_PARA_BAJAR = 2; // dos reportes seguidos (≈ 4 s) por debajo del objetivo
const FPS_MAXIMO_CREIBLE = 240;

export type EstadoCalidad = { calidad: Calidad; lecturas: number; bajas: number };

export const ESTADO_INICIAL: EstadoCalidad = { calidad: 'alta', lecturas: 0, bajas: 0 };

const SIGUIENTE: Record<Calidad, Calidad> = { alta: 'media', media: 'baja', baja: 'baja' };

/** Valida un FPS que llega por el túnel del WebView: número finito entre 0 y 240. */
export function fpsValido(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= FPS_MAXIMO_CREIBLE;
}

/**
 * Registra una lectura y decide la calidad. Nunca sube de calidad (evita oscilar).
 * La primera lectura se ignora: incluye la compilación de shaders y la carga del modelo.
 */
export function registrarLectura(e: EstadoCalidad, fps: number): EstadoCalidad {
  const lecturas = e.lecturas + 1;
  if (lecturas === 1) return { ...e, lecturas };
  const bajas = fps < FPS_OBJETIVO ? e.bajas + 1 : 0;
  if (bajas >= LECTURAS_BAJAS_PARA_BAJAR && e.calidad !== 'baja') {
    // Al cambiar de calidad el Canvas se recrea: se vuelve a ignorar la primera lectura.
    return { calidad: SIGUIENTE[e.calidad], lecturas: 0, bajas: 0 };
  }
  return { ...e, lecturas, bajas };
}
