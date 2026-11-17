import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TrazadoPista } from '@/components/TrazadoPista';
import { Boton } from '@/components/ui/Boton';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { LucesSalida } from '@/features/checkin/LucesSalida';
import { buscarPista, type CodigoPais } from '@/data/pistas';
import { useUsuario } from '@/features/auth/SesionContext';
import { cuentaRegresiva, rangoHoras } from '@/lib/fechas';
import { colores, fuentes } from '@/theme/tokens';

const COLORES_PAIS: Record<CodigoPais, [string, string, string]> = {
  MX: ['#006847', '#FFFFFF', '#CE1126'],
  IT: ['#009246', '#FFFFFF', '#CE2B37'],
  GB: ['#012169', '#FFFFFF', '#C8102E'],
  JP: ['#FFFFFF', '#BC002D', '#FFFFFF'],
  BR: ['#009C3B', '#FFDF00', '#002776'],
  MC: ['#CE1126', '#FFFFFF', '#CE1126'],
};

// Los parámetros llegan del escáner tras un check-in `valido`. Vienen por la URL, así que se validan.
const Parametros = z.object({
  cabina: z.string().regex(/^CAB-\d{2}$/),
  pista: z.string().max(40),
  inicia: z.iso.datetime({ offset: true }),
  termina: z.iso.datetime({ offset: true }),
});

export default function Entorno() {
  const crudos = useLocalSearchParams();
  const parametros = Parametros.safeParse(crudos);
  const reserva = parametros.success ? parametros.data : null;
  const usuario = useUsuario();
  const pista = reserva ? buscarPista(reserva.pista) : undefined;
  const restante = useTiempoRestante(reserva?.termina ?? new Date(0).toISOString());
  const { width } = useWindowDimensions();
  if (!reserva || !pista) {
    return (
      <SafeAreaView style={[estilos.raiz, estilos.contenido]}>
        <Cuerpo>No pudimos cargar tu entorno. Vuelve a escanear el QR de la cabina.</Cuerpo>
        <Boton texto="Volver al paddock" variante="contorno" onPress={() => router.dismissTo('/(tabs)')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.raiz}>
      <View style={estilos.franja}>
        {COLORES_PAIS[pista.codigoPais].map((c, i) => (
          <View key={i} style={[estilos.flex, { backgroundColor: c }]} />
        ))}
      </View>
      <View style={estilos.contenido}>
        <Etiqueta color={colores.verde}>Entorno personalizado · Listo</Etiqueta>
        <Titulo tamano={44}>{`Bienvenido\na ${reserva.cabina}, ${usuario.primerNombre}`}</Titulo>
        <LucesSalida />
        <Tarjeta style={estilos.mapa}>
          <TrazadoPista pistaId={pista.id} ancho={width - 90} modo="apagado" />
        </Tarjeta>
        <View style={estilos.datos}>
          <Dato etiqueta="Pista" valor={pista.nombreCorto} />
          <Dato etiqueta="Horario" valor={rangoHoras(reserva.inicia, reserva.termina)} />
          <View style={estilos.flex}>
            <Cuerpo color={colores.textoSecundario}>Tiempo restante</Cuerpo>
            <Cifra color={colores.amarillo} style={estilos.contador}>{restante}</Cifra>
          </View>
        </View>
        <View style={estilos.botones}>
          <Boton texto="Ver mi monoplaza" onPress={() => router.push('/garage')} />
          <Boton texto="Volver al paddock" variante="contorno" onPress={() => router.dismissTo('/(tabs)')} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={estilos.flex}>
      <Cuerpo color={colores.textoSecundario}>{etiqueta}</Cuerpo>
      <Cuerpo style={estilos.valor}>{valor}</Cuerpo>
    </View>
  );
}

function useTiempoRestante(terminaIso: string): string {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return cuentaRegresiva(new Date(terminaIso).getTime() - ahora);
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  franja: { flexDirection: 'row', height: 6 },
  flex: { flex: 1 },
  contenido: { flex: 1, padding: 20, gap: 16 },
  mapa: { alignItems: 'center', paddingVertical: 20 },
  datos: { flexDirection: 'row', gap: 12 },
  valor: { fontFamily: fuentes.cuerpoSemi, fontSize: 17 },
  contador: { fontSize: 20, marginTop: 2 },
  botones: { marginTop: 'auto', gap: 12 },
});
