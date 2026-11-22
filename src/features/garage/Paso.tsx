import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { colores, radios, TAP_MIN } from '@/theme/tokens';

type Props = { etiqueta: string; valor: number; min: number; max: number; paso: number; onCambio: (v: number) => void; unidad?: string };

/** Control − valor + (sin dependencias nativas, funciona en Expo Go). */
export function Paso({ etiqueta, valor, min, max, paso, onCambio, unidad }: Props) {
  const cambiar = (delta: number) => onCambio(Math.min(max, Math.max(min, valor + delta)));
  return (
    <View style={estilos.fila}>
      <Cuerpo color={colores.textoSecundario} style={estilos.flex}>{etiqueta}</Cuerpo>
      <Pressable accessibilityRole="button" accessibilityLabel={`Bajar ${etiqueta}`} disabled={valor <= min} onPress={() => cambiar(-paso)} style={[estilos.boton, valor <= min && estilos.inactivo]}>
        <Minus size={18} color={colores.texto} />
      </Pressable>
      <Cifra style={estilos.valor}>{`${valor}${unidad ?? ''}`}</Cifra>
      <Pressable accessibilityRole="button" accessibilityLabel={`Subir ${etiqueta}`} disabled={valor >= max} onPress={() => cambiar(paso)} style={[estilos.boton, valor >= max && estilos.inactivo]}>
        <Plus size={18} color={colores.texto} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  boton: { width: TAP_MIN, height: TAP_MIN, borderRadius: radios.sm, borderWidth: 1, borderColor: colores.lineaFuerte, alignItems: 'center', justifyContent: 'center' },
  inactivo: { opacity: 0.35 },
  valor: { minWidth: 56, textAlign: 'center', fontSize: 17 },
});
