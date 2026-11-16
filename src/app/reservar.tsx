import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Segmentado } from '@/components/ui/Segmentado';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { buscarPista, PISTAS } from '@/data/pistas';
import { CABINAS, HORARIOS, HORARIOS_OCUPADOS, type Cabina, type CabinaId } from '@/data/simulados';
import { diaCorto, mesCorto, mesLargo, proximosDias } from '@/lib/fechas';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

type Duracion = '30' | '60';
const DIAS_VISIBLES = 5;
const DURACIONES: readonly { valor: Duracion; texto: string }[] = [
  { valor: '30', texto: '30 min' },
  { valor: '60', texto: '60 min' },
];

export default function Reservar() {
  const { pista: pistaParam } = useLocalSearchParams<{ pista?: string }>();
  const pista = buscarPista(pistaParam) ?? PISTAS[0];
  const dias = proximosDias(DIAS_VISIBLES);

  const [diaIdx, setDiaIdx] = useState(0);
  const [horaSel, setHoraSel] = useState<string>('18:00');
  const [cabinaSel, setCabinaSel] = useState<CabinaId>('CAB-02');
  const [duracion, setDuracion] = useState<Duracion>('30');

  const dia = dias[diaIdx];
  const resumen = `${diaCorto(dia)} ${dia.getDate()} ${mesCorto(dia)} · ${horaSel} · ${duracion} min`;

  const confirmar = () => {
    // Fase 1: simulado. En la fase 4 se inserta en `reservas` y la BD rechaza traslapes.
    Alert.alert('Reserva simulada', `${resumen} en ${cabinaSel}.`, [{ text: 'OK', onPress: () => router.navigate('/reservas') }]);
  };

  return (
    <Pantalla
      pie={
        <>
          <View style={estilos.filaEntre}>
            <View>
              <Cuerpo color={colores.textoSecundario}>Resumen</Cuerpo>
              <Cuerpo style={estilos.resumen}>{resumen}</Cuerpo>
            </View>
            <Cifra color={colores.amarillo} style={estilos.cifraMedia}>{cabinaSel}</Cifra>
          </View>
          <Boton texto="Confirmar reserva" onPress={confirmar} />
        </>
      }>
      <Encabezado etiqueta={pista.nombreCorto} titulo="Reservar cabina" />

      <Seccion titulo={`Día · ${mesLargo(dia)}`}>
        <View style={estilos.fila}>
          {dias.map((d, i) => (
            <Opcion key={d.toISOString()} activa={i === diaIdx} onPress={() => setDiaIdx(i)} estilo={estilos.dia}>
              <Text style={[estilos.diaSemana, i === diaIdx && estilos.textoActivo]}>{diaCorto(d)}</Text>
              <Text style={[estilos.diaNumero, i === diaIdx && estilos.textoActivo]}>{d.getDate()}</Text>
            </Opcion>
          ))}
        </View>
      </Seccion>

      <Seccion titulo="Hora de inicio">
        <View style={estilos.rejilla}>
          {HORARIOS.map((h) => {
            const ocupado = HORARIOS_OCUPADOS.includes(h);
            return (
              <Opcion key={h} activa={h === horaSel} ocupada={ocupado} onPress={() => setHoraSel(h)} estilo={estilos.hora}>
                <Text style={[estilos.horaTexto, h === horaSel && estilos.textoActivo, ocupado && estilos.tachado]}>{h}</Text>
              </Opcion>
            );
          })}
        </View>
      </Seccion>

      <Seccion titulo="Cabina">
        {CABINAS.map((c) => (
          <FilaCabina key={c.id} cabina={c} activa={c.id === cabinaSel} onPress={() => setCabinaSel(c.id)} />
        ))}
      </Seccion>

      <View style={estilos.filaEntre}>
        <Cuerpo color={colores.textoSecundario} style={estilos.subtitulo}>Duración</Cuerpo>
        <Segmentado opciones={DURACIONES} valor={duracion} onCambio={setDuracion} style={estilos.duracion} />
      </View>
    </Pantalla>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={estilos.seccion}>
      <Cuerpo color={colores.textoSecundario} style={estilos.subtitulo}>{titulo}</Cuerpo>
      {children}
    </View>
  );
}

type OpcionProps = { activa: boolean; ocupada?: boolean; onPress: () => void; estilo: object; children: React.ReactNode };

function Opcion({ activa, ocupada, onPress, estilo, children }: OpcionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activa, disabled: !!ocupada }}
      disabled={ocupada}
      onPress={onPress}
      style={[estilos.opcion, estilo, activa && estilos.opcionActiva, ocupada && estilos.opcionOcupada]}>
      {children}
    </Pressable>
  );
}

function FilaCabina({ cabina, activa, onPress }: { cabina: Cabina; activa: boolean; onPress: () => void }) {
  const enMantenimiento = cabina.estado === 'mantenimiento';
  const colorEstado = activa ? colores.blanco : enMantenimiento ? colores.textoSecundario : colores.verde;
  return (
    <Opcion activa={activa} ocupada={enMantenimiento} onPress={onPress} estilo={estilos.cabina}>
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
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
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
  opcionOcupada: { borderStyle: 'dashed', borderColor: colores.lineaFuerte, backgroundColor: 'transparent' },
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
  duracion: { width: 190 },
  resumen: { fontFamily: fuentes.cuerpoSemi, fontSize: 17 },
  cifraMedia: { fontSize: 16 },
});
