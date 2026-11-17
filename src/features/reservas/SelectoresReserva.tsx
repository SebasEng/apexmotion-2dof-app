import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Cuerpo } from '@/components/ui/Texto';
import type { Cabina } from '@/features/reservas/api';
import type { EstadoSlot } from '@/features/reservas/disponibilidad';
import { diaCorto } from '@/lib/fechas';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

// Piezas visuales de la pantalla Reservar (sin lógica de datos).

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={estilos.seccion}>
      <Cuerpo color={colores.textoSecundario} style={estilos.subtitulo}>{titulo}</Cuerpo>
      {children}
    </View>
  );
}

type OpcionProps = { activa: boolean; deshabilitada?: boolean; onPress: () => void; estilo: StyleProp<ViewStyle>; etiqueta: string; children: ReactNode };

function Opcion({ activa, deshabilitada, onPress, estilo, etiqueta, children }: OpcionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: activa, disabled: !!deshabilitada }}
      disabled={deshabilitada}
      onPress={onPress}
      style={[estilos.opcion, estilo, activa && estilos.opcionActiva, deshabilitada && estilos.opcionDeshabilitada]}>
      {children}
    </Pressable>
  );
}

export function SelectorDias({ dias, indice, onCambio }: { dias: Date[]; indice: number; onCambio: (i: number) => void }) {
  return (
    <View style={estilos.fila}>
      {dias.map((d, i) => (
        <Opcion key={d.toISOString()} activa={i === indice} onPress={() => onCambio(i)} estilo={estilos.dia} etiqueta={`${diaCorto(d)} ${d.getDate()}`}>
          <Text style={[estilos.diaSemana, i === indice && estilos.textoActivo]}>{diaCorto(d)}</Text>
          <Text style={[estilos.diaNumero, i === indice && estilos.textoActivo]}>{d.getDate()}</Text>
        </Opcion>
      ))}
    </View>
  );
}

type SelectorHorasProps = { horas: readonly string[]; seleccion: string | null; estadoDe: (h: string) => EstadoSlot; onCambio: (h: string) => void };

export function SelectorHoras({ horas, seleccion, estadoDe, onCambio }: SelectorHorasProps) {
  return (
    <View style={estilos.rejilla}>
      {horas.map((h) => {
        const estado = estadoDe(h);
        const libre = estado === 'libre';
        const etiqueta = libre ? h : `${h}, ${estado === 'ocupado' ? 'ocupado' : 'ya pasó'}`;
        return (
          <Opcion key={h} activa={h === seleccion && libre} deshabilitada={!libre} onPress={() => onCambio(h)} estilo={estilos.hora} etiqueta={etiqueta}>
            <Text style={[estilos.horaTexto, h === seleccion && libre && estilos.textoActivo, !libre && estilos.tachado]}>{h}</Text>
          </Opcion>
        );
      })}
    </View>
  );
}

export function FilaCabina({ cabina, activa, onPress }: { cabina: Cabina; activa: boolean; onPress: () => void }) {
  const enMantenimiento = cabina.estado === 'mantenimiento';
  const colorEstado = activa ? colores.blanco : enMantenimiento ? colores.textoSecundario : colores.verde;
  return (
    <Opcion activa={activa} deshabilitada={enMantenimiento} onPress={onPress} estilo={estilos.cabina} etiqueta={`${cabina.id}, ${enMantenimiento ? 'en mantenimiento' : 'disponible'}`}>
      <Text style={[estilos.cabinaId, activa && estilos.textoActivo, enMantenimiento && estilos.atenuado]}>{cabina.id}</Text>
      <Cuerpo color={colorEstado}>{enMantenimiento ? 'En mantenimiento' : 'Disponible'}</Cuerpo>
    </Opcion>
  );
}

const estilos = StyleSheet.create({
  seccion: { gap: 10 },
  subtitulo: { fontFamily: fuentes.cuerpoSemi },
  fila: { flexDirection: 'row', gap: 8 },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: {
    minHeight: TAP_MIN + 4,
    borderRadius: radios.md,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcionActiva: { backgroundColor: colores.rojo, borderColor: colores.rojo },
  opcionDeshabilitada: { borderStyle: 'dashed', borderColor: colores.lineaFuerte, backgroundColor: 'transparent' },
  dia: { flex: 1, paddingVertical: 10, gap: 2 },
  diaSemana: { fontFamily: fuentes.cuerpo, fontSize: 14, color: colores.texto },
  diaNumero: { fontFamily: fuentes.titulo, fontSize: 26, color: colores.texto },
  textoActivo: { color: colores.blanco },
  hora: { width: '23%', flexGrow: 1 },
  horaTexto: { fontFamily: fuentes.mono, fontSize: 16, color: colores.texto },
  tachado: { textDecorationLine: 'line-through', color: colores.textoTerciario },
  cabina: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, minHeight: TAP_MIN + 16 },
  cabinaId: { fontFamily: fuentes.monoBold, fontSize: 18, color: colores.texto },
  atenuado: { color: colores.textoTerciario },
});
