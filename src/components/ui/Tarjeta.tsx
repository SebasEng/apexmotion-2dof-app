import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores, radios } from '@/theme/tokens';

type Props = { children: ReactNode; style?: StyleProp<ViewStyle>; radio?: number };

export function Tarjeta({ children, style, radio = radios.xl }: Props) {
  return <View style={[estilos.base, { borderRadius: radio }, style]}>{children}</View>;
}

const estilos = StyleSheet.create({
  base: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.linea, padding: 16, overflow: 'hidden' },
});
