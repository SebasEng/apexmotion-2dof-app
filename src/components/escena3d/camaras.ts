// Posiciones de cámara del Garage. El auto mide ~4.6 de largo, centrado en el origen,
// con la nariz hacia +Z y el piso en y = 0. Módulo PURO.
import type { Vista } from './tipos';

export type Encuadre = { posicion: [number, number, number]; objetivo: [number, number, number] };

export const ENCUADRES: Record<Vista, Encuadre> = {
  isometrica: { posicion: [5.2, 3.4, 6.2], objetivo: [0, 0.45, 0] },
  cenital: { posicion: [0, 9.5, 0.01], objetivo: [0, 0, 0] },
  frontal: { posicion: [0, 1.0, 6.8], objetivo: [0, 0.5, 0] },
  lateral: { posicion: [7.2, 1.1, 0], objetivo: [0, 0.5, 0] },
  trasera: { posicion: [0, 1.4, -6.8], objetivo: [0, 0.5, 0] },
  // Ojos del piloto mirando hacia la nariz.
  cabina: { posicion: [0, 0.98, -0.35], objetivo: [0, 0.75, 4] },
};

/** Encuadre de entrada al garage: la cámara baja desde arriba. */
export const ENCUADRE_ENTRADA: Encuadre = { posicion: [2, 12, 12], objetivo: [0, 0, 0] };
