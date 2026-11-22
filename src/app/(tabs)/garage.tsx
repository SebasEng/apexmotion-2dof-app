import { router, useFocusEffect } from 'expo-router';
import { Calendar, Gauge, ScanLine } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { sesionActual } from '@/features/garage/sesionActual';
import { useMisReservas } from '@/features/reservas/useMisReservas';
import { rangoHoras } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import { colores } from '@/theme/tokens';

/** Pestaña Garage: lleva a la mesa de control si hay una sesión con check-in; si no, dice qué falta. */
export default function PestanaGarage() {
  const { reservas, ahora } = useMisReservas();
  const [conCheckin, setConCheckin] = useState<ReadonlySet<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      let vivo = true;
      // RLS: solo regresan los check-ins propios.
      supabase
        .from('checkins')
        .select('reserva_id')
        .then(({ data, error }) => {
          if (!vivo) return;
          if (error) console.warn('[garage] checkins', error.code);
          setConCheckin(new Set((data ?? []).map((c: { reserva_id: string }) => c.reserva_id)));
        });
      return () => {
        vivo = false;
      };
    }, []),
  );

  const s = sesionActual(reservas, conCheckin, ahora.getTime());

  return (
    <Pantalla>
      <Encabezado etiqueta="Simulador 2DOF" titulo="Garage" conAtras={false} />
      <Tarjeta style={estilos.gap}>
        {s.tipo === 'abierta' ? (
          <>
            <Etiqueta color={colores.verde}>Garage abierto</Etiqueta>
            <Titulo tamano={30} style={estilos.sinMayus}>{`Cabina ${s.reserva.cabina_id}`}</Titulo>
            <Cuerpo color={colores.textoSecundario}>{`Tu sesión: ${rangoHoras(s.reserva.inicia, s.reserva.termina)}`}</Cuerpo>
            <Boton texto="Entrar a la mesa de control" iconoIzq={Gauge} onPress={() => router.push({ pathname: '/control/[cabina]', params: { cabina: s.reserva.cabina_id } })} />
          </>
        ) : s.tipo === 'falta_qr' ? (
          <>
            <Etiqueta color={colores.amarillo}>Falta el check-in</Etiqueta>
            <Titulo tamano={30} style={estilos.sinMayus}>{`Cabina ${s.reserva.cabina_id}`}</Titulo>
            <Cuerpo color={colores.textoSecundario}>Ya es tu horario. Escanea el QR pegado en la cabina para abrir el garage.</Cuerpo>
            <Boton texto="Escanear QR" iconoIzq={ScanLine} onPress={() => router.push('/escaner')} />
          </>
        ) : (
          <>
            <Etiqueta color={colores.textoSecundario}>Garage cerrado</Etiqueta>
            <Cuerpo color={colores.textoSecundario}>El garage se abre durante tu reserva, después de escanear el QR de la cabina.</Cuerpo>
            <View style={estilos.fila}>
              <Boton texto="Reservar" iconoIzq={Calendar} style={estilos.flex} onPress={() => router.push('/reservar')} />
              <Boton texto="Escanear" iconoIzq={ScanLine} variante="contorno" style={estilos.flex} onPress={() => router.push('/escaner')} />
            </View>
          </>
        )}
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  gap: { gap: 12 },
  fila: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  sinMayus: { textTransform: 'none' },
});
