import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Segmentado } from '@/components/ui/Segmentado';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { buscarPista, PISTAS } from '@/data/pistas';
import { useConfirmarReserva } from '@/features/reservas/useConfirmarReserva';
import { estadoDeHorario, inicioAhora } from '@/features/reservas/disponibilidad';
import { HORA_APERTURA, SelectorHoraInicio } from '@/features/reservas/SelectorHoraInicio';
import { FilaCabina, Seccion, SelectorDias } from '@/features/reservas/SelectoresReserva';
import { useDisponibilidad } from '@/features/reservas/useDisponibilidad';
import { diaCorto, mesCorto, mesLargo, proximosDias } from '@/lib/fechas';
import { colores, fuentes } from '@/theme/tokens';

type Duracion = '30' | '60';
const DIAS_VISIBLES = 5;
const DURACIONES: readonly { valor: Duracion; texto: string }[] = [
  { valor: '30', texto: '30 min' },
  { valor: '60', texto: '60 min' },
];

export default function Reservar() {
  const { pista: pistaParam } = useLocalSearchParams<{ pista?: string }>();
  const pista = buscarPista(pistaParam) ?? PISTAS[0];
  const [dias] = useState(() => proximosDias(DIAS_VISIBLES));
  const [diaIdx, setDiaIdx] = useState(0);
  const [hora, setHora] = useState<string | null>(null);
  const [cabinaSel, setCabinaSel] = useState('CAB-01');
  const [duracion, setDuracion] = useState<Duracion>('30');
  const dia = dias[diaIdx];
  const { cargando, error, cabinas, ocupados, consultadoEn: ahora, recargar } = useDisponibilidad(dia);
  const { enviando, confirmar } = useConfirmarReserva(recargar);

  const minutos = Number(duracion);
  const esHoy = diaIdx === 0;
  const estadoDe = useMemo(
    () => (h: string) => estadoDeHorario({ dia, hora: h, minutos, cabinaId: cabinaSel, ocupados, ahora }),
    [dia, minutos, cabinaSel, ocupados, ahora],
  );
  // Con error de carga no se ofrece reservar: la disponibilidad mostrada podría ser vieja.
  const seleccionValida = !error && hora !== null && estadoDe(hora) === 'libre';
  const alConfirmar = () => {
    if (hora && seleccionValida) void confirmar({ dia, hora, minutos, cabinaId: cabinaSel, pistaId: pista.id });
  };

  const resumen = hora ? `${diaCorto(dia)} ${dia.getDate()} ${mesCorto(dia)} · ${hora} · ${duracion} min` : 'Elige una hora';

  return (
    <Pantalla
      pie={
        <>
          <View style={estilos.filaEntre}>
            <View style={estilos.flex}>
              <Cuerpo color={colores.textoSecundario}>Resumen</Cuerpo>
              <Cuerpo style={estilos.resumen}>{resumen}</Cuerpo>
            </View>
            <Cifra color={colores.amarillo} style={estilos.cifraMedia}>{cabinaSel}</Cifra>
          </View>
          <Boton texto={enviando ? 'Reservando…' : 'Confirmar reserva'} onPress={alConfirmar} deshabilitado={!seleccionValida || enviando} />
        </>
      }>
      <Encabezado etiqueta={pista.nombreCorto} titulo="Reservar cabina" />
      <Seccion titulo={`Día · ${mesLargo(dia)}`}>
        <SelectorDias dias={dias} indice={diaIdx} onCambio={(i) => { setDiaIdx(i); setHora(null); }} />
      </Seccion>
      {error ? <Aviso texto={error} onReintentar={recargar} /> : null}
      <Seccion titulo="Hora de inicio">
        {cargando ? <ActivityIndicator color={colores.rojoTexto} /> : null}
        {!cargando && !error ? (
          <SelectorHoraInicio
            key={dia.toISOString()}
            inicioAhora={esHoy ? inicioAhora(ahora) : null}
            horaMinima={esHoy ? ahora.getHours() : HORA_APERTURA}
            seleccion={hora}
            estadoDe={estadoDe}
            onCambio={setHora}
          />
        ) : null}
      </Seccion>
      <Seccion titulo="Cabina">
        {cabinas.map((c) => (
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

function Aviso({ texto, onReintentar }: { texto: string; onReintentar: () => void }) {
  return (
    <View style={estilos.aviso}>
      <Cuerpo color={colores.rojoTexto}>{texto}</Cuerpo>
      <Boton texto="Reintentar" variante="contorno" onPress={onReintentar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  subtitulo: { fontFamily: fuentes.cuerpoSemi },
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  duracion: { width: 190 },
  resumen: { fontFamily: fuentes.cuerpoSemi, fontSize: 17 },
  cifraMedia: { fontSize: 16 },
  aviso: { gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colores.rojo, backgroundColor: colores.rojoTinte },
});
