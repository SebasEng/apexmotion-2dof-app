import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colores, fuentes } from '@/theme/tokens';

type Props = { children: ReactNode; style?: StyleProp<TextStyle>; color?: string; numberOfLines?: number };

/** Títulos en Saira Condensed 800, siempre en mayúsculas. */
export function Titulo({ children, style, color = colores.texto, tamano = 36 }: Props & { tamano?: number }) {
  return (
    <Text accessibilityRole="header" style={[estilos.titulo, { color, fontSize: tamano, lineHeight: tamano * 1.02 }, style]}>
      {children}
    </Text>
  );
}

/** Etiquetas en JetBrains Mono, mayúsculas espaciadas (ej. "GARAGE · FICHA TÉCNICA"). */
export function Etiqueta({ children, style, color = colores.rojoTexto }: Props) {
  return <Text style={[estilos.etiqueta, { color }, style]}>{children}</Text>;
}

/** Texto de cuerpo en Inter. */
export function Cuerpo({ children, style, color = colores.texto, numberOfLines }: Props) {
  return (
    <Text numberOfLines={numberOfLines} style={[estilos.cuerpo, { color }, style]}>
      {children}
    </Text>
  );
}

/** Cifras y datos en JetBrains Mono. */
export function Cifra({ children, style, color = colores.texto }: Props) {
  return <Text style={[estilos.cifra, { color }, style]}>{children}</Text>;
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: fuentes.titulo, textTransform: 'uppercase' },
  etiqueta: { fontFamily: fuentes.mono, fontSize: 12, letterSpacing: 2.4, textTransform: 'uppercase' },
  cuerpo: { fontFamily: fuentes.cuerpo, fontSize: 15, lineHeight: 21 },
  cifra: { fontFamily: fuentes.mono, fontSize: 14 },
});
