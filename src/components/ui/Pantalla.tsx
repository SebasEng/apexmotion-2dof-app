import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colores } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  /** Contenido fijo debajo del scroll (ej. botón "Confirmar reserva"). */
  pie?: ReactNode;
  desplazable?: boolean;
  bordes?: Edge[];
  style?: StyleProp<ViewStyle>;
};

export const MARGEN_PANTALLA = 20;

export function Pantalla({ children, pie, desplazable = true, bordes = ['top'], style }: Props) {
  return (
    <SafeAreaView edges={bordes} style={estilos.raiz}>
      {desplazable ? (
        <ScrollView contentContainerStyle={[estilos.contenido, style]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[estilos.contenido, estilos.lleno, style]}>{children}</View>
      )}
      {pie ? <View style={estilos.pie}>{pie}</View> : null}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: MARGEN_PANTALLA, gap: 16, paddingBottom: 32 },
  lleno: { flex: 1 },
  pie: {
    paddingHorizontal: MARGEN_PANTALLA,
    paddingTop: 14,
    paddingBottom: 20,
    gap: 12,
    backgroundColor: colores.superficieAlta,
    borderTopWidth: 1,
    borderTopColor: colores.linea,
  },
});
