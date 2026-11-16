import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Etiqueta } from '@/components/ui/Texto';
import { colores } from '@/theme/tokens';

const TOTAL_LUCES = 5;
const MS_POR_LUZ = 1000;
const MS_APAGADO = 1500;

/** Semáforo de salida: se encienden 5 luces, se apagan juntas y vuelve a empezar. */
export function LucesSalida() {
  const [encendidas, setEncendidas] = useState(0);

  useEffect(() => {
    const espera = encendidas === TOTAL_LUCES ? MS_APAGADO : MS_POR_LUZ;
    const t = setTimeout(() => setEncendidas((n) => (n >= TOTAL_LUCES ? 0 : n + 1)), espera);
    return () => clearTimeout(t);
  }, [encendidas]);

  return (
    <View style={estilos.caja} accessibilityLabel={`Luces de salida: ${encendidas} de ${TOTAL_LUCES} encendidas`}>
      <Etiqueta color={colores.textoSecundario}>Luces de salida</Etiqueta>
      <View style={estilos.fila}>
        {Array.from({ length: TOTAL_LUCES }, (_, i) => (
          <View key={i} style={[estilos.luz, i < encendidas ? estilos.encendida : estilos.apagada]} />
        ))}
      </View>
    </View>
  );
}

const LADO = 46;

const estilos = StyleSheet.create({
  caja: {
    alignItems: 'center',
    gap: 22,
    paddingVertical: 26,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.superficie,
  },
  fila: { flexDirection: 'row', gap: 14 },
  luz: { width: LADO, height: LADO, borderRadius: LADO / 2 },
  encendida: {
    backgroundColor: colores.luzEncendida,
    shadowColor: colores.luzEncendida,
    shadowOpacity: 0.8,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  apagada: { backgroundColor: colores.luzApagada },
});
