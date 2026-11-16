import { router } from 'expo-router';
import { ArrowRight, Bell, Calendar, Flag, ScanLine, type LucideIcon } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Bandera } from '@/components/Bandera';
import { PlaceholderEscena3D } from '@/components/escena3d/PlaceholderEscena3D';
import { Boton } from '@/components/ui/Boton';
import { BotonIcono } from '@/components/ui/BotonIcono';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { buscarPista } from '@/data/pistas';
import { PROXIMA_RESERVA, USUARIO_SIMULADO } from '@/data/simulados';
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
  return (
    <View style={estilos.cabecera}>
      <View style={estilos.avatar}>
        <Text style={estilos.iniciales}>{USUARIO_SIMULADO.iniciales}</Text>
      </View>
      <View style={estilos.saludo}>
        <Cuerpo color={colores.textoSecundario}>{saludoSegunHora()}</Cuerpo>
        <Titulo tamano={30} style={estilos.sinMayus}>{`Hola, ${USUARIO_SIMULADO.nombre}`}</Titulo>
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
  const pista = buscarPista(PROXIMA_RESERVA.pistaId);
  if (!pista) return null;
  return (
    <Tarjeta style={estilos.gap}>
      <View style={estilos.filaEntre}>
        <Etiqueta color={colores.amarillo}>Tu próxima sesión</Etiqueta>
        <Cuerpo color={colores.textoSecundario}>{esHoy(PROXIMA_RESERVA.inicia) ? 'Hoy' : 'Próximamente'}</Cuerpo>
      </View>
      <View style={estilos.filaPista}>
        <Bandera codigo={pista.codigoPais} ancho={44} />
        <View style={estilos.flex}>
          <Cuerpo style={estilos.nombrePista}>{pista.nombre}</Cuerpo>
          <Cuerpo color={colores.textoSecundario}>
            {`${rangoHoras(PROXIMA_RESERVA.inicia, PROXIMA_RESERVA.termina)} · Cabina ${PROXIMA_RESERVA.cabinaId}`}
          </Cuerpo>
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
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: colores.rojo,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iniciales: { fontFamily: fuentes.cuerpoBold, color: colores.texto, fontSize: 18 },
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
