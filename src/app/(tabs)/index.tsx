import { router } from 'expo-router';
import { Activity, Calendar, Flag, Lightbulb, OctagonX, Power, ScanLine, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Boton } from '@/components/ui/Boton';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { MANUAL, PASOS_GARAGE, type EntradaManual, type IconoManual } from '@/data/manual';
import { useUsuario } from '@/features/auth/SesionContext';
import { proximaReserva } from '@/features/reservas/disponibilidad';
import { useMisReservas } from '@/features/reservas/useMisReservas';
import { esHoy, rangoHoras, saludoSegunHora } from '@/lib/fechas';
import { colores, fuentes, radios } from '@/theme/tokens';

const ICONOS: Record<IconoManual, LucideIcon> = {
  paro: OctagonX,
  habilitar: Power,
  modo: Flag,
  luces: Lightbulb,
  telemetria: Activity,
  seguridad: ShieldCheck,
};

/** Inicio: manual de lo que se controla en el garage + cómo llegar a él. */
export default function Inicio() {
  const usuario = useUsuario();
  return (
    <Pantalla>
      <View style={estilos.cabecera}>
        <Avatar usuario={usuario} />
        <View style={estilos.flex}>
          <Cuerpo color={colores.textoSecundario}>{saludoSegunHora()}</Cuerpo>
          <Titulo tamano={30} style={estilos.sinMayus}>{`Hola, ${usuario.primerNombre}`}</Titulo>
        </View>
      </View>

      <ProximaSesion />

      <Etiqueta>Cómo entrar al garage</Etiqueta>
      <Tarjeta style={estilos.gap}>
        {PASOS_GARAGE.map((p, i) => (
          <View key={p.titulo} style={estilos.paso}>
            <View style={estilos.numero}>
              <Cifra color={colores.blanco}>{String(i + 1)}</Cifra>
            </View>
            <View style={estilos.flex}>
              <Cuerpo style={estilos.semi}>{p.titulo}</Cuerpo>
              <Cuerpo color={colores.textoSecundario} style={estilos.nota}>{p.texto}</Cuerpo>
            </View>
          </View>
        ))}
      </Tarjeta>

      <Etiqueta>Manual · Lo que puedes controlar</Etiqueta>
      {MANUAL.map((e) => (
        <EntradaDeManual key={e.id} entrada={e} />
      ))}
    </Pantalla>
  );
}

function EntradaDeManual({ entrada }: { entrada: EntradaManual }) {
  const Icono = ICONOS[entrada.id];
  const critico = entrada.id === 'paro' || entrada.id === 'seguridad';
  return (
    <Tarjeta style={[estilos.gap, critico && estilos.bordeRojo]}>
      <View style={estilos.paso}>
        <View style={[estilos.icono, critico && { backgroundColor: colores.rojoTinte }]}>
          <Icono size={22} color={critico ? colores.rojoTexto : colores.texto} />
        </View>
        <Cuerpo style={[estilos.semi, estilos.flex]}>{entrada.titulo}</Cuerpo>
      </View>
      <Cuerpo color={colores.textoSecundario}>{entrada.queHace}</Cuerpo>
      {entrada.reglas.map((r) => (
        <Cuerpo key={r} color={colores.textoTerciario} style={estilos.nota}>{`•  ${r}`}</Cuerpo>
      ))}
    </Tarjeta>
  );
}

function ProximaSesion() {
  const { cargando, error, reservas, ahora, recargar } = useMisReservas();
  const proxima = proximaReserva(reservas, ahora);

  return (
    <Tarjeta style={estilos.gap}>
      <Etiqueta color={colores.amarillo}>Tu próxima sesión</Etiqueta>
      {error && !proxima ? (
        <>
          <Cuerpo color={colores.rojoTexto}>{error}</Cuerpo>
          <Boton variante="contorno" texto="Reintentar" onPress={recargar} />
        </>
      ) : proxima ? (
        <>
          <Cuerpo style={estilos.semi}>{`Cabina ${proxima.cabina_id}`}</Cuerpo>
          <Cuerpo color={colores.textoSecundario}>
            {`${esHoy(proxima.inicia) ? 'Hoy' : new Date(proxima.inicia).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })} · ${rangoHoras(proxima.inicia, proxima.termina)}`}
          </Cuerpo>
          <Boton texto="Escanear QR al llegar" iconoIzq={ScanLine} onPress={() => router.push('/escaner')} />
        </>
      ) : (
        <>
          <Cuerpo color={colores.textoSecundario}>{cargando ? 'Buscando tus reservas…' : 'No tienes sesiones próximas.'}</Cuerpo>
          <Boton texto="Reservar cabina" iconoIzq={Calendar} onPress={() => router.push('/reservar')} />
        </>
      )}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  sinMayus: { textTransform: 'none' },
  gap: { gap: 10 },
  semi: { fontFamily: fuentes.cuerpoSemi, fontSize: 17 },
  nota: { fontSize: 14, lineHeight: 19 },
  paso: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  numero: { width: 32, height: 32, borderRadius: 16, backgroundColor: colores.rojo, alignItems: 'center', justifyContent: 'center' },
  icono: { width: 40, height: 40, borderRadius: radios.sm, backgroundColor: colores.superficieAlta, alignItems: 'center', justifyContent: 'center' },
  bordeRojo: { borderColor: colores.rojo },
});
