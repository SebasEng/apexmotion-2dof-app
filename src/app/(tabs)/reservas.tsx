import { router } from 'expo-router';
import { CalendarPlus } from 'lucide-react-native';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Bandera } from '@/components/Bandera';
import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { buscarPista } from '@/data/pistas';
import { cancelarReserva, type Reserva } from '@/features/reservas/api';
import { useMisReservas } from '@/features/reservas/useMisReservas';
import { esHoy, rangoHoras } from '@/lib/fechas';
import { colores, fuentes, TAP_MIN } from '@/theme/tokens';

type Situacion = 'activa' | 'terminada' | 'cancelada';

function situacion(r: Reserva, ahora: number): Situacion {
  if (r.estado === 'cancelada') return 'cancelada';
  return new Date(r.termina).getTime() < ahora ? 'terminada' : 'activa';
}

const ETIQUETAS: Record<Situacion, { texto: string; color: string }> = {
  activa: { texto: 'ACTIVA', color: colores.verde },
  terminada: { texto: 'TERMINADA', color: colores.textoTerciario },
  cancelada: { texto: 'CANCELADA', color: colores.rojoTexto },
};

export default function Reservas() {
  const { cargando, error, reservas, ahora, recargar } = useMisReservas();

  const cancelar = (r: Reserva) => {
    Alert.alert('Cancelar reserva', `¿Cancelar ${r.cabina_id} a las ${rangoHoras(r.inicia, r.termina)}?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          const res = await cancelarReserva(r.id);
          if (!res.ok) Alert.alert('No se pudo cancelar', res.mensaje);
          await recargar();
        },
      },
    ]);
  };

  return (
    <Pantalla>
      <Encabezado etiqueta="Cabinas" titulo="Mis reservas" conAtras={false} />
      <Boton texto="Nueva reserva" iconoIzq={CalendarPlus} onPress={() => router.push('/reservar')} />
      {cargando && reservas.length === 0 ? <ActivityIndicator color={colores.rojoTexto} /> : null}
      {error ? (
        <View style={estilos.aviso}>
          <Cuerpo color={colores.rojoTexto}>{error}</Cuerpo>
          <Boton texto="Reintentar" variante="contorno" onPress={recargar} />
        </View>
      ) : null}
      {!cargando && !error && reservas.length === 0 ? (
        <Cuerpo color={colores.textoSecundario} style={estilos.centrado}>Aún no tienes reservas.</Cuerpo>
      ) : null}
      {reservas.map((r) => (
        <FilaReserva key={r.id} reserva={r} situacion={situacion(r, ahora.getTime())} onCancelar={() => cancelar(r)} />
      ))}
    </Pantalla>
  );
}

function FilaReserva({ reserva, situacion: s, onCancelar }: { reserva: Reserva; situacion: Situacion; onCancelar: () => void }) {
  const pista = buscarPista(reserva.pista_id ?? undefined);
  const etiqueta = ETIQUETAS[s];
  const fecha = esHoy(reserva.inicia) ? 'Hoy' : new Date(reserva.inicia).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
  return (
    <Tarjeta style={estilos.tarjeta}>
      <View style={estilos.fila}>
        {pista ? <Bandera codigo={pista.codigoPais} ancho={40} /> : null}
        <View style={estilos.flex}>
          <Cuerpo style={estilos.nombre}>{pista?.nombre ?? 'Pista'}</Cuerpo>
          <Cuerpo color={colores.textoSecundario}>{`${fecha} · ${rangoHoras(reserva.inicia, reserva.termina)}`}</Cuerpo>
        </View>
        <View style={estilos.derecha}>
          <Cifra color={colores.amarillo}>{reserva.cabina_id}</Cifra>
          <Cifra color={etiqueta.color} style={estilos.estado}>{etiqueta.texto}</Cifra>
        </View>
      </View>
      {s === 'activa' ? (
        <Pressable accessibilityRole="button" onPress={onCancelar} style={estilos.cancelar}>
          <Text style={estilos.cancelarTexto}>Cancelar reserva</Text>
        </Pressable>
      ) : null}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: 10 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.cuerpoSemi, fontSize: 16 },
  derecha: { alignItems: 'flex-end', gap: 4 },
  estado: { fontSize: 11, letterSpacing: 1.2 },
  cancelar: { minHeight: TAP_MIN, justifyContent: 'center', alignSelf: 'flex-start' },
  cancelarTexto: { fontFamily: fuentes.cuerpoSemi, color: colores.rojoTexto, fontSize: 15 },
  centrado: { textAlign: 'center' },
  aviso: { gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colores.rojo, backgroundColor: colores.rojoTinte },
});
