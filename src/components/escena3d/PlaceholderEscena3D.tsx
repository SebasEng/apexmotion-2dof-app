import { Box } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { EscenaId } from '@/components/escena3d/tipos';
import { Cifra } from '@/components/ui/Texto';
import { colores } from '@/theme/tokens';

type Props = { escena: EscenaId; detalle?: string; style?: StyleProp<ViewStyle> };

/** Caja temporal de la fase 1. En la fase 5 se reemplaza por <Escena3D /> (DOM component). */
export function PlaceholderEscena3D({ escena, detalle, style }: Props) {
  return (
    <View style={[estilos.caja, style]} accessibilityLabel={`Escena 3D ${escena}, pendiente`}>
      <Box size={28} color={colores.textoTerciario} />
      <Cifra color={colores.textoSecundario}>escena 3D aquí</Cifra>
      <Cifra color={colores.textoTerciario} style={estilos.detalle}>
        {escena}
        {detalle ? ` · ${detalle}` : ''}
      </Cifra>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: {
    flex: 1,
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colores.lineaFuerte,
    borderRadius: 16,
    backgroundColor: colores.superficieAlta,
  },
  detalle: { fontSize: 12 },
});
