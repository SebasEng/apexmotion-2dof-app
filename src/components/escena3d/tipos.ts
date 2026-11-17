// API serializable de <Escena3D /> (DOM component). Módulo PURO: lo importan el lado nativo y el web.

export const ESCENAS = ['plataforma', 'circuito', 'garage', 'pitlane'] as const;
export const VISTAS = ['isometrica', 'cenital', 'frontal', 'lateral', 'trasera', 'cabina'] as const;
export const CALIDADES = ['alta', 'media', 'baja'] as const;

export type EscenaId = (typeof ESCENAS)[number];
export type Vista = (typeof VISTAS)[number];
export type Calidad = (typeof CALIDADES)[number];
