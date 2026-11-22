// Manual de la pantalla de inicio: qué se puede controlar desde el garage y con qué reglas.
// Las reglas son las que implementa la app (src/features/garage); si cambia una, se cambia aquí.

export type IconoManual = 'paro' | 'habilitar' | 'modo' | 'luces' | 'telemetria' | 'seguridad';

export type EntradaManual = { id: IconoManual; titulo: string; queHace: string; reglas: string[] };

export const MANUAL: readonly EntradaManual[] = [
  {
    id: 'paro',
    titulo: 'Paro remoto',
    queHace: 'Detiene el simulador desde el teléfono con un solo toque. Siempre está visible en el garage.',
    reglas: [
      'Se marca "detenido" solo cuando la telemetría lo confirma.',
      'Si no llega confirmación en 3 s, usa la seta física.',
      'Para quitarlo, mantén presionado 2 s.',
    ],
  },
  {
    id: 'habilitar',
    titulo: 'Habilitar / Standby',
    queHace: 'Permite que los motores se muevan o los deja en espera.',
    reglas: ['El switch físico de la cabina sigue siendo el maestro.', 'El estado cambia cuando la telemetría lo confirma, no al tocar.'],
  },
  {
    id: 'modo',
    titulo: 'Modo de carrera',
    queHace: 'Le dice al simulador qué categoría vas a manejar; el microcontrolador ajusta su control (PID) para ese modo.',
    reglas: ['Hoy está disponible Fórmula 4. F3, GT3, Rally y Karting llegarán después.', 'Solo se cambia en Standby, nunca con el simulador en movimiento.'],
  },
  {
    id: 'luces',
    titulo: 'Luces del cockpit',
    queHace: 'Tira LED WS2815: color, efecto (fijo, respirar, barrido, arcoíris), velocidad del efecto y brillo.',
    reglas: ['Modo tacómetro: verde, amarillo y rojo según las RPM.', 'Los cambios se mandan al tocar "Aplicar luces".'],
  },
  {
    id: 'telemetria',
    titulo: 'Telemetría y chasis 3D',
    queHace: 'El chasis 3D se inclina con los encoders. Además ves ángulos real y de consigna, esfuerzo de los motores, temperaturas, RPM y el estado del enlace.',
    reglas: ['Temperatura: alerta a 45 °C y crítico a 70 °C (el corte lo hace el simulador).', 'Si no llegan datos en 2 s, dejan de mostrarse como actuales.'],
  },
  {
    id: 'seguridad',
    titulo: 'Seguridad',
    queHace: 'La seta física de paro siempre tiene prioridad sobre la app.',
    reglas: [
      'El garage solo funciona con la app abierta en primer plano.',
      'Si la app pierde el enlace o sales del garage, el simulador entra a paro.',
    ],
  },
];

export const PASOS_GARAGE = [
  { titulo: 'Reserva', texto: 'Elige cabina, día, hora y duración.' },
  { titulo: 'Escanea el QR', texto: 'Desde 10 minutos antes de tu horario, en la cabina.' },
  { titulo: 'Entra al garage', texto: 'Se abre la mesa de control de tu cabina hasta que termine tu reserva.' },
] as const;
