import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colores, radios } from '@/theme/tokens';

type Props = {
  icono: LucideIcon;
  etiqueta: string;
  onPress: () => void;
  redondo?: boolean;
  activo?: boolean;
  style?: StyleProp<ViewStyle>;
};

const LADO = 52;

/** Botón cuadrado (o redondo) de solo ícono. `etiqueta` es para lectores de pantalla. */
export function BotonIcono({ icono: Icono, etiqueta, onPress, redondo, activo, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        estilos.base,
        redondo && estilos.redondo,
        activo && estilos.activo,
        pressed && estilos.presionado,
        style,
      ]}>
      <Icono size={22} color={activo ? colores.fondo : colores.texto} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    width: LADO,
    height: LADO,
    borderRadius: radios.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.linea,
  },
  redondo: { borderRadius: LADO / 2, backgroundColor: 'rgba(12,13,16,0.7)', borderWidth: 0 },
  activo: { backgroundColor: colores.texto },
  presionado: { opacity: 0.6 },
});
