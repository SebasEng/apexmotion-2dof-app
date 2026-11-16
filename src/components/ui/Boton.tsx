import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

type Variante = 'primario' | 'contorno';

type Props = {
  texto: string;
  onPress: () => void;
  variante?: Variante;
  iconoIzq?: LucideIcon;
  iconoDer?: LucideIcon;
  deshabilitado?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Boton({ texto, onPress, variante = 'primario', iconoIzq: Izq, iconoDer: Der, deshabilitado, style }: Props) {
  const esPrimario = variante === 'primario';
  const colorTexto = esPrimario ? colores.blanco : colores.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.base,
        esPrimario ? estilos.primario : estilos.contorno,
        (pressed || deshabilitado) && estilos.atenuado,
        style,
      ]}>
      <View style={estilos.fila}>
        {Izq ? <Izq size={20} color={colorTexto} /> : null}
        <Text style={[estilos.texto, { color: colorTexto }]}>{texto}</Text>
        {Der ? <Der size={20} color={colorTexto} /> : null}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: { minHeight: TAP_MIN + 12, borderRadius: radios.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primario: { backgroundColor: colores.rojo },
  contorno: { borderWidth: 1, borderColor: colores.lineaFuerte, backgroundColor: 'transparent' },
  atenuado: { opacity: 0.6 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  texto: { fontFamily: fuentes.cuerpoBold, fontSize: 17 },
});
