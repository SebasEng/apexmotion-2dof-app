// Posiciones de cámara del garage. El auto (~3.7 de largo) va sobre el chasis, con la nariz hacia +Z;
// el pivote del chasis está a 0.55 sobre el piso. Módulo PURO.
import type { Vista } from './tipos';

export type Encuadre = { posicion: [number, number, number]; objetivo: [number, number, number] };

export const ENCUADRES: Record<Vista, Encuadre> = {
  isometrica: { posicion: [5.2, 3.6, 6.2], objetivo: [0, 0.8, 0] },
  cenital: { posicion: [0, 9.5, 0.01], objetivo: [0, 0, 0] },
  frontal: { posicion: [0, 1.4, 6.8], objetivo: [0, 0.8, 0] },
  lateral: { posicion: [5.6, 1.4, 0], objetivo: [0, 0.8, 0] },
  trasera: { posicion: [0, 1.7, -6.8], objetivo: [0, 0.8, 0] },
  // Ojos del piloto mirando hacia la nariz.
  cabina: { posicion: [0, 1.45, -0.3], objetivo: [0, 1.1, 4] },
};
