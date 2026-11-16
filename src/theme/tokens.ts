// Tokens del diseño aprobado (lienzo "ApexMotion Reservas — pantallas").

export const colores = {
  fondo: '#0C0D10',
  superficie: '#16181D',
  superficieAlta: '#111318',
  linea: '#2A2E36',
  lineaFuerte: '#3B404B',
  texto: '#F2F3F5',
  textoSecundario: '#A3A9B4',
  textoTerciario: '#7D8491',
  rojo: '#D40000',
  rojoTexto: '#FF4B4B',
  amarillo: '#FFC629',
  verde: '#3DDC84',
  blanco: '#FFFFFF',
  googleTexto: '#1F1F1F',
  rojoTinte: '#1F1012',
  amarilloTinte: '#1A1710',
  amarilloBorde: '#4A3C14',
  verdeTinte: '#12261B',
  luzEncendida: '#FF2D2D',
  luzApagada: '#2A1416',
  fondoVisor: '#14120F',
} as const;

export const radios = { sm: 12, md: 14, lg: 16, xl: 20 } as const;

export const espacios = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** Área táctil mínima (guías de accesibilidad de Android e iOS). */
export const TAP_MIN = 44;

export const fuentes = {
  titulo: 'SairaCondensed_800ExtraBold',
  tituloBold: 'SairaCondensed_700Bold',
  cuerpo: 'Inter_400Regular',
  cuerpoMedio: 'Inter_500Medium',
  cuerpoSemi: 'Inter_600SemiBold',
  cuerpoBold: 'Inter_700Bold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;
