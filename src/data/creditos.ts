// Atribuciones. El bloque del modelo 3D reproduce docs/CREDITOS_MODELO.txt tal cual (CC BY 4.0 lo exige).

export type Credito = {
  titulo: string;
  autor: string;
  licencia: string;
  enlaceObra?: string;
  enlaceLicencia?: string;
  notas?: string[];
};

export const CREDITO_MODELO: Credito = {
  titulo: 'Modelo 3D: "2026 Mercedes W17"',
  autor: 'Dave Love SketchFab (@Tyler_Dave)',
  licencia: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
  enlaceObra: 'https://sketchfab.com/3d-models/2026-mercedes-w17-b806f1e70aa343219e7158169549b97b',
  enlaceLicencia: 'https://creativecommons.org/licenses/by/4.0/',
  notas: [
    'Cambios hechos para esta app (16-nov-2026):',
    '- Malla simplificada de 267,690 a 93,571 triángulos (glTF Transform 4.5.1, simplify ratio 0.3).',
    '- Texturas reducidas a 1024 px como máximo y convertidas a WebP.',
    '- Geometría comprimida con meshopt (EXT_meshopt_compression). Tamaño: 30.9 MB -> 2.2 MB.',
    'La licencia cubre el modelo 3D; las marcas de equipo y patrocinadores de la decoración pertenecen a sus dueños. Uso académico, sin publicación en tiendas.',
  ],
};

export const OTROS_CREDITOS: readonly Credito[] = [
  {
    titulo: 'Trazados de circuitos',
    autor: 'bacinger/f1-circuits · © 2019-2025 Tomislav Bacinger',
    licencia: 'MIT',
    enlaceObra: 'https://github.com/bacinger/f1-circuits',
    notas: ['Simplificados a rutas SVG y divididos en 3 sectores aproximados (no son los oficiales de la FIA).'],
  },
  {
    titulo: 'Tipografías Saira Condensed, Inter y JetBrains Mono',
    autor: '© The Saira Project Authors, © The Inter Project Authors, © The JetBrains Mono Project Authors',
    licencia: 'SIL Open Font License 1.1',
    enlaceLicencia: 'https://openfontlicense.org',
  },
  { titulo: 'Íconos', autor: '© Lucide Contributors', licencia: 'ISC', enlaceObra: 'https://lucide.dev' },
  {
    titulo: 'Motor 3D',
    autor: '© three.js authors (three.js) · © Poimandres (@react-three/fiber, @react-three/drei) · © Yomotsu (camera-controls)',
    licencia: 'MIT',
    enlaceObra: 'https://threejs.org',
  },
  { titulo: 'Datos de pistas', autor: 'Longitud y vueltas: formula1.com (consultado el 16-nov-2026)', licencia: 'Referencia' },
  { titulo: 'Ficha técnica del Garage', autor: 'Valores de referencia ficticios', licencia: 'No son datos oficiales del W17' },
];
