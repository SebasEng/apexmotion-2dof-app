import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Cuerpo } from '@/components/ui/Texto';
import { aHorario, type EstadoSlot } from '@/features/reservas/disponibilidad';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

export const HORA_APERTURA = 7;
export const HORA_CIERRE = 23; // último inicio posible: 23:45
const CUARTOS = [0, 15, 30, 45] as const;

type Props = {
  /** "HH:MM" para el botón Ahora (solo hoy), o null si no aplica. */
  inicioAhora: string | null;
  /** Primera hora que vale la pena mostrar (hoy: la hora actual). */
  horaMinima: number;
  seleccion: string | null;
  estadoDe: (inicio: string) => EstadoSlot;
  onCambio: (inicio: string) => void;
};

/** Hora de inicio flexible: "Ahora", o una hora y un cuarto (:00 :15 :30 :45). */
export function SelectorHoraInicio({ inicioAhora, horaMinima, seleccion, estadoDe, onCambio }: Props) {
  const [horaVista, setHoraVista] = useState<number | null>(null);
  const horas = Array.from({ length: HORA_CIERRE - Math.max(HORA_APERTURA, horaMinima) + 1 }, (_, i) => Math.max(HORA_APERTURA, horaMinima) + i);
  const horaLibre = (h: number) => CUARTOS.some((m) => estadoDe(aHorario(h, m)) === 'libre');
  const ahoraLibre = inicioAhora !== null && estadoDe(inicioAhora) === 'libre';

  return (
    <View style={estilos.caja}>
      {inicioAhora ? (
        <Chip texto={`Ahora · ${inicioAhora}`} activo={seleccion === inicioAhora} deshabilitado={!ahoraLibre} onPress={() => onCambio(inicioAhora)} ancho />
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.fila}>
        {horas.map((h) => (
          <Chip key={h} texto={`${String(h).padStart(2, '0')} h`} activo={horaVista === h} deshabilitado={!horaLibre(h)} onPress={() => setHoraVista(h)} />
        ))}
      </ScrollView>
      {horaVista !== null ? (
        <View style={estilos.fila}>
          {CUARTOS.map((m) => {
            const inicio = aHorario(horaVista, m);
            const estado = estadoDe(inicio);
            return <Chip key={m} texto={inicio} activo={seleccion === inicio} deshabilitado={estado !== 'libre'} tachado={estado === 'ocupado'} onPress={() => onCambio(inicio)} />;
          })}
        </View>
      ) : (
        <Cuerpo color={colores.textoTerciario}>Elige una hora para ver los cuartos disponibles.</Cuerpo>
      )}
    </View>
  );
}

type ChipProps = { texto: string; activo: boolean; deshabilitado: boolean; tachado?: boolean; ancho?: boolean; onPress: () => void };

function Chip({ texto, activo, deshabilitado, tachado, ancho, onPress }: ChipProps) {
  const etiqueta = deshabilitado ? `${texto}, no disponible` : texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: activo, disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={[estilos.chip, ancho && estilos.ancho, activo && !deshabilitado && estilos.activo, deshabilitado && estilos.deshabilitado]}>
      <Text style={[estilos.texto, activo && !deshabilitado && estilos.textoActivo, deshabilitado && estilos.textoDeshabilitado, tachado && estilos.tachado]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  caja: { gap: 10 },
  fila: { flexDirection: 'row', gap: 8 },
  chip: {
    minHeight: TAP_MIN + 4,
    minWidth: 68,
    paddingHorizontal: 12,
    borderRadius: radios.md,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  ancho: { alignSelf: 'stretch' },
  activo: { backgroundColor: colores.rojo, borderColor: colores.rojo },
  deshabilitado: { borderStyle: 'dashed', borderColor: colores.lineaFuerte, backgroundColor: 'transparent' },
  texto: { fontFamily: fuentes.mono, fontSize: 16, color: colores.texto },
  textoActivo: { color: colores.blanco },
  textoDeshabilitado: { color: colores.textoTerciario },
  tachado: { textDecorationLine: 'line-through' },
});
