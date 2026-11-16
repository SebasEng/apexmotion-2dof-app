// Datos simulados de la fase 1. Se reemplazan por Supabase en las fases 2 a 4.

export type CabinaId = 'CAB-01' | 'CAB-02' | 'CAB-03';
export type EstadoCabina = 'disponible' | 'mantenimiento';

export type Cabina = { id: CabinaId; estado: EstadoCabina };

export type ReservaSimulada = {
  id: string;
  pistaId: string;
  cabinaId: CabinaId;
  inicia: string;
  termina: string;
};

export const USUARIO_SIMULADO = { nombre: 'Hernán', iniciales: 'HN', correo: 'usuario@ejemplo.com' } as const;

export const CABINAS: readonly Cabina[] = [
  { id: 'CAB-01', estado: 'disponible' },
  { id: 'CAB-02', estado: 'disponible' },
  { id: 'CAB-03', estado: 'mantenimiento' },
];

export const HORARIOS = ['16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30'] as const;

/** Horarios ocupados de ejemplo (en la fase 4 salen de la base de datos). */
export const HORARIOS_OCUPADOS: readonly string[] = ['17:00', '19:00'];

function hoyALas(hora: number, minuto: number): string {
  const d = new Date();
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();
}

export const PROXIMA_RESERVA: ReservaSimulada = {
  id: 'sim-1',
  pistaId: 'hermanos-rodriguez',
  cabinaId: 'CAB-02',
  inicia: hoyALas(18, 0),
  termina: hoyALas(18, 30),
};

export const RESERVAS_SIMULADAS: readonly ReservaSimulada[] = [
  PROXIMA_RESERVA,
  { id: 'sim-2', pistaId: 'monza', cabinaId: 'CAB-01', inicia: hoyALas(10, 0), termina: hoyALas(11, 0) },
];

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
