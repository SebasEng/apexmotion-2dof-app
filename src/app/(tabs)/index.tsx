import { router } from 'expo-router';
import { ArrowRight, Bell, Calendar, Flag, ScanLine, type LucideIcon } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Bandera } from '@/components/Bandera';
import { PlaceholderEscena3D } from '@/components/escena3d/PlaceholderEscena3D';
import { Boton } from '@/components/ui/Boton';
import { BotonIcono } from '@/components/ui/BotonIcono';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { buscarPista } from '@/data/pistas';
import { useUsuario } from '@/features/auth/SesionContext';
import { proximaReserva } from '@/features/reservas/disponibilidad';
import { useMisReservas } from '@/features/reservas/useMisReservas';
import { esHoy, rangoHoras, saludoSegunHora } from '@/lib/fechas';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

export default function Paddock() {
  return (
    <Pantalla>
      <Cabecera />
      <TarjetaCircuito />
      <ProximaSesion />
      <View style={estilos.accesos}>
        <AccesoRapido icono={Flag} texto="Elegir pista" onPress={() => router.navigate('/pistas')} />
        <AccesoRapido icono={Calendar} texto="Reservar cabina" onPress={() => router.push('/reservar')} />
      </View>
    </Pantalla>
  );
}

function Cabecera() {
  const usuario = useUsuario();
  return (
    <View style={estilos.cabecera}>
      <Avatar usuario={usuario} />
      <View style={estilos.saludo}>
        <Cuerpo color={colores.textoSecundario}>{saludoSegunHora()}</Cuerpo>
        <Titulo tamano={30} style={estilos.sinMayus}>{`Hola, ${usuario.primerNombre}`}</Titulo>
      </View>
      <BotonIcono icono={Bell} etiqueta="Notificaciones" onPress={() => Alert.alert('Notificaciones', 'Sin avisos por ahora.')} />
    </View>
  );
}

function TarjetaCircuito() {
  return (
    <Tarjeta style={estilos.tarjetaCircuito}>
      <View style={estilos.filaEntre}>
        <Etiqueta color={colores.textoSecundario}>Vista superior · En pista</Etiqueta>
        <Etiqueta color={colores.rojoTexto}>● Live</Etiqueta>
      </View>
      <PlaceholderEscena3D escena="circuito" detalle="isométrica" style={estilos.escena} />
      <View style={estilos.filaEntre}>
        <View>
          <Titulo tamano={28} style={estilos.sinMayus}>Monoplaza ’26</Titulo>
          <Cuerpo color={colores.textoSecundario}>Toca para ver el garage</Cuerpo>
        </View>
        <Boton texto="Ver garage" iconoDer={ArrowRight} onPress={() => router.push('/garage')} />
      </View>
    </Tarjeta>
  );
}

function ProximaSesion() {
  const { cargando, error, reservas, ahora, recargar } = useMisReservas();
  const proxima = proximaReserva(reservas, ahora);
  const pista = proxima ? buscarPista(proxima.pista_id ?? undefined) : undefined;

  if (error && !proxima) {
    return (
      <Tarjeta style={estilos.gap}>
        <Etiqueta color={colores.amarillo}>Tu próxima sesión</Etiqueta>
        <Cuerpo color={colores.rojoTexto}>{error}</Cuerpo>
        <Boton variante="contorno" texto="Reintentar" onPress={recargar} />
      </Tarjeta>
    );
  }

  if (!proxima || !pista) {
    return (
      <Tarjeta style={estilos.gap}>
        <Etiqueta color={colores.amarillo}>Tu próxima sesión</Etiqueta>
        <Cuerpo color={colores.textoSecundario}>{cargando ? 'Buscando tus reservas…' : 'No tienes sesiones próximas.'}</Cuerpo>
        <Boton variante="contorno" texto="Reservar cabina" iconoIzq={Calendar} onPress={() => router.push('/reservar')} />
      </Tarjeta>
    );
  }

  return (
    <Tarjeta style={estilos.gap}>
      <View style={estilos.filaEntre}>
        <Etiqueta color={colores.amarillo}>Tu próxima sesión</Etiqueta>
        <Cuerpo color={colores.textoSecundario}>{esHoy(proxima.inicia) ? 'Hoy' : new Date(proxima.inicia).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' })}</Cuerpo>
      </View>
      <View style={estilos.filaPista}>
        <Bandera codigo={pista.codigoPais} ancho={44} />
        <View style={estilos.flex}>
          <Cuerpo style={estilos.nombrePista}>{pista.nombre}</Cuerpo>
          <Cuerpo color={colores.textoSecundario}>{`${rangoHoras(proxima.inicia, proxima.termina)} · Cabina ${proxima.cabina_id}`}</Cuerpo>
        </View>
      </View>
      <Boton variante="contorno" texto="Escanear QR al llegar" iconoIzq={ScanLine} onPress={() => router.push('/escaner')} />
    </Tarjeta>
  );
}

function AccesoRapido({ icono: Icono, texto, onPress }: { icono: LucideIcon; texto: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [estilos.acceso, pressed && { opacity: 0.7 }]}>
      <Icono size={26} color={colores.rojoTexto} />
      <Cuerpo style={estilos.nombrePista}>{texto}</Cuerpo>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  saludo: { flex: 1 },
  sinMayus: { textTransform: 'none' },
  tarjetaCircuito: { gap: 14 },
  escena: { minHeight: 220 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  gap: { gap: 14 },
  filaPista: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1 },
  nombrePista: { fontFamily: fuentes.cuerpoSemi, fontSize: 17 },
  accesos: { flexDirection: 'row', gap: 12 },
  acceso: {
    flex: 1,
    minHeight: TAP_MIN * 2,
    gap: 12,
    padding: 16,
    borderRadius: radios.xl,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.linea,
  },
});
