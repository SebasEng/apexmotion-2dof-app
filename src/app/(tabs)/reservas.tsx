import { router } from 'expo-router';
import { CalendarPlus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bandera } from '@/components/Bandera';
import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { buscarPista } from '@/data/pistas';
import { RESERVAS_SIMULADAS, type ReservaSimulada } from '@/data/simulados';
import { esHoy, rangoHoras } from '@/lib/fechas';
import { colores, fuentes } from '@/theme/tokens';

export default function Reservas() {
  // Hora de referencia fijada al montar (las reglas de React piden render puro, sin Date.now()).
  const [ahora] = useState(() => Date.now());
  return (
    <Pantalla>
      <Encabezado etiqueta="Cabinas" titulo="Mis reservas" conAtras={false} />
      <Boton texto="Nueva reserva" iconoIzq={CalendarPlus} onPress={() => router.push('/reservar')} />
      {RESERVAS_SIMULADAS.map((r) => (
        <FilaReserva key={r.id} reserva={r} ahora={ahora} />
      ))}
      <Cuerpo color={colores.textoTerciario} style={estilos.nota}>
        Datos de ejemplo. En la fase 4 se leen de Supabase.
      </Cuerpo>
    </Pantalla>
  );
}

function FilaReserva({ reserva, ahora }: { reserva: ReservaSimulada; ahora: number }) {
  const pista = buscarPista(reserva.pistaId);
  const yaTermino = new Date(reserva.termina).getTime() < ahora;
  return (
    <Tarjeta style={estilos.fila}>
      {pista ? <Bandera codigo={pista.codigoPais} ancho={40} /> : null}
      <View style={estilos.flex}>
        <Cuerpo style={estilos.nombre}>{pista?.nombre ?? reserva.pistaId}</Cuerpo>
        <Cuerpo color={colores.textoSecundario}>
          {`${esHoy(reserva.inicia) ? 'Hoy' : new Date(reserva.inicia).toLocaleDateString('es-MX')} · ${rangoHoras(reserva.inicia, reserva.termina)}`}
        </Cuerpo>
      </View>
      <View style={estilos.derecha}>
        <Cifra color={colores.amarillo}>{reserva.cabinaId}</Cifra>
        <Cifra color={yaTermino ? colores.textoTerciario : colores.verde} style={estilos.estado}>
          {yaTermino ? 'TERMINADA' : 'ACTIVA'}
        </Cifra>
      </View>
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1, gap: 2 },
  nombre: { fontFamily: fuentes.cuerpoSemi, fontSize: 16 },
  derecha: { alignItems: 'flex-end', gap: 4 },
  estado: { fontSize: 11, letterSpacing: 1.2 },
  nota: { textAlign: 'center', fontSize: 13 },
});
