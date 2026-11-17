// Ficha técnica del Garage.
export type DatoFicha = { etiqueta: string; valor: string };
export type SeccionFicha = { datos: [DatoFicha, DatoFicha, DatoFicha, DatoFicha]; destacados: [DatoFicha, DatoFicha] };
export type PestanaFicha = 'motor' | 'chasis' | 'aero';

// Valores de referencia FICTICIOS pero verosímiles (reglamento 2026). No son datos oficiales del W17.
export const FICHA_TECNICA: Record<PestanaFicha, SeccionFicha> = {
  motor: {
    datos: [
      { etiqueta: 'Unidad de potencia', valor: 'V6 1.6 L turbo' },
      { etiqueta: 'Potencia combinada', valor: '≈ 1,000 hp' },
      { etiqueta: 'Motor eléctrico (MGU-K)', valor: '350 kW' },
      { etiqueta: 'Combustible', valor: '100 % sostenible' },
    ],
    destacados: [
      { etiqueta: 'Velocidad máx.', valor: '345 km/h' },
      { etiqueta: '0–100 km/h', valor: '2.6 s' },
    ],
  },
  chasis: {
    datos: [
      { etiqueta: 'Monocasco', valor: 'Fibra de carbono' },
      { etiqueta: 'Peso mínimo', valor: '≈ 770 kg' },
      { etiqueta: 'Distancia entre ejes', valor: '3,400 mm' },
      { etiqueta: 'Ancho total', valor: '1,900 mm' },
    ],
    destacados: [
      { etiqueta: 'Rines', valor: '18 in' },
      { etiqueta: 'Frenos', valor: 'Carbono' },
    ],
  },
  aero: {
    datos: [
      { etiqueta: 'Alerón delantero', valor: 'Activo, 2 modos' },
      { etiqueta: 'Alerón trasero', valor: 'Activo, 2 modos' },
      { etiqueta: 'Modo curva', valor: 'Carga alta' },
      { etiqueta: 'Modo recta', valor: 'Baja resistencia' },
    ],
    destacados: [
      { etiqueta: 'Carga vs. 2025', valor: '≈ −30 %' },
      { etiqueta: 'Resistencia', valor: '≈ −55 %' },
    ],
  },
};
