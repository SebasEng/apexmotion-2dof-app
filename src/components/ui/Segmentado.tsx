import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

type Opcion<T extends string> = { valor: T; texto: string };

type Props<T extends string> = {
  opciones: readonly Opcion<T>[];
  valor: T;
  onCambio: (valor: T) => void;
  style?: StyleProp<ViewStyle>;
};

/** Control segmentado (pestañas Motor/Chasis/Aero, duración 30/60 min). */
export function Segmentado<T extends string>({ opciones, valor, onCambio, style }: Props<T>) {
  return (
    <View accessibilityRole="tablist" style={[estilos.contenedor, style]}>
      {opciones.map((op) => {
        const activo = op.valor === valor;
        return (
          <Pressable
            key={op.valor}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            onPress={() => onCambio(op.valor)}
            style={[estilos.opcion, activo && estilos.opcionActiva]}>
            <Text style={[estilos.texto, activo && estilos.textoActivo]}>{op.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.linea,
    borderRadius: radios.lg,
    padding: 4,
  },
  opcion: { flex: 1, minHeight: TAP_MIN, alignItems: 'center', justifyContent: 'center', borderRadius: radios.sm },
  opcionActiva: { backgroundColor: colores.texto },
  texto: { fontFamily: fuentes.cuerpoSemi, fontSize: 16, color: colores.textoSecundario },
  textoActivo: { color: colores.fondo },
});
