// API serializable de <Escena3D /> (DOM component). Módulo PURO: lo importan el lado nativo y el web.
// Proyecto final: la única escena es el garage, con el chasis inclinado según la telemetría.

export const VISTAS = ['isometrica', 'cenital', 'frontal', 'lateral', 'trasera', 'cabina'] as const;
export const CALIDADES = ['alta', 'media', 'baja'] as const;

export type Vista = (typeof VISTAS)[number];
export type Calidad = (typeof CALIDADES)[number];
