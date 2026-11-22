import { Lock } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo, Etiqueta } from '@/components/ui/Texto';
import type { ModoCarrera } from '@/features/garage/api';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

type Props = {
  modos: ModoCarrera[];
  seleccionado: string | null;
  aplicadoFirmware: string | null;
  /** El modo solo cambia en Standby: las ganancias PID no se cambian con el simulador moviéndose. */
  editable: boolean;
  onElegir: (id: string) => void;
};

export function SelectorModo({ modos, seleccionado, aplicadoFirmware, editable, onElegir }: Props) {
  return (
    <Tarjeta style={estilos.tarjeta}>
      <Etiqueta color={colores.textoSecundario}>Modo de carrera</Etiqueta>
      <View style={estilos.fila}>
        {modos.map((m) => {
          const activo = m.id === seleccionado;
          const elegible = m.disponible && editable;
          return (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              accessibilityState={{ selected: activo, disabled: !elegible }}
              accessibilityLabel={m.disponible ? `Modo ${m.nombre}` : `${m.nombre}, próximamente`}
              disabled={!elegible}
              onPress={() => onElegir(m.id)}
              style={[estilos.chip, activo && estilos.chipActivo, !m.disponible && estilos.chipBloqueado]}>
              {!m.disponible ? <Lock size={14} color={colores.textoTerciario} /> : null}
              <Text style={[estilos.chipTexto, activo && estilos.chipTextoActivo, !m.disponible && estilos.chipTextoBloqueado]}>{m.id}</Text>
            </Pressable>
          );
        })}
      </View>
      <Cuerpo color={colores.textoSecundario} style={estilos.nota}>
        {!editable
          ? 'Pon el simulador en Standby para cambiar el modo.'
          : aplicadoFirmware
            ? `Aplicado en el simulador: ${aplicadoFirmware}`
            : seleccionado
              ? `${seleccionado} enviado. El firmware aún no confirma el modo.`
              : 'Elige el modo. El simulador ajusta su PID según el modo.'}
      </Cuerpo>
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: 12 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: TAP_MIN,
    minWidth: 64,
    paddingHorizontal: 14,
    borderRadius: radios.sm,
    borderWidth: 1,
    borderColor: colores.lineaFuerte,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chipActivo: { backgroundColor: colores.rojo, borderColor: colores.rojo },
  chipBloqueado: { borderStyle: 'dashed', opacity: 0.6 },
  chipTexto: { fontFamily: fuentes.monoBold, fontSize: 15, color: colores.texto },
  chipTextoActivo: { color: colores.blanco },
  chipTextoBloqueado: { color: colores.textoTerciario },
  nota: { fontSize: 13 },
});
