import { router } from 'expo-router';
import { Flashlight, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonIcono } from '@/components/ui/BotonIcono';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { ESTADOS_CHECKIN, type EstadoCheckin } from '@/features/checkin/estados';
import { HojaResultado } from '@/features/checkin/HojaResultado';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

const LADO_MARCO = 240;
const CABINA_SIMULADA = 'CAB-02';

export default function Escaner() {
  const [linterna, setLinterna] = useState(false);
  const [resultado, setResultado] = useState<EstadoCheckin | null>(null);

  return (
    <SafeAreaView style={estilos.raiz}>
      <View style={estilos.superior}>
        <BotonIcono icono={X} etiqueta="Cerrar escáner" redondo onPress={() => router.back()} />
        <View style={estilos.pildora}>
          <Cifra style={estilos.pildoraTexto}>CHECK-IN DE CABINA</Cifra>
        </View>
        <BotonIcono icono={Flashlight} etiqueta="Linterna" redondo activo={linterna} onPress={() => setLinterna((v) => !v)} />
      </View>

      <View style={estilos.centro}>
        <View style={estilos.marco}>
          <Esquinas />
          <Cifra color={colores.textoTerciario}>cámara aquí (fase 4)</Cifra>
          <View style={estilos.laser} />
        </View>
        <View style={estilos.pista}>
          <Cuerpo style={estilos.centrado}>Apunta al QR pegado en la cabina del simulador</Cuerpo>
        </View>
        {resultado ? null : <SimuladorEstados onElegir={setResultado} />}
      </View>

      {resultado ? <HojaResultado estado={resultado} cabinaId={CABINA_SIMULADA} onReintentar={() => setResultado(null)} /> : null}
    </SafeAreaView>
  );
}

/** Solo fase 1: permite ver cada estado del diseño sin cámara ni base de datos. */
function SimuladorEstados({ onElegir }: { onElegir: (e: EstadoCheckin) => void }) {
  return (
    <View style={estilos.simulador}>
      <Cifra color={colores.textoTerciario} style={estilos.centrado}>SIMULAR RESULTADO</Cifra>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.simuladorFila}>
        {ESTADOS_CHECKIN.map((e) => (
          <Pressable key={e} accessibilityRole="button" onPress={() => onElegir(e)} style={estilos.chip}>
            <Text style={estilos.chipTexto}>{e}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function Esquinas() {
  return (
    <>
      <View style={[estilos.esquina, estilos.esqSupIzq]} />
      <View style={[estilos.esquina, estilos.esqSupDer]} />
      <View style={[estilos.esquina, estilos.esqInfIzq]} />
      <View style={[estilos.esquina, estilos.esqInfDer]} />
    </>
  );
}

const GROSOR = 4;
const LARGO = 44;

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondoVisor },
  superior: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
  pildora: { backgroundColor: 'rgba(12,13,16,0.75)', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  pildoraTexto: { letterSpacing: 2.4, fontSize: 13 },
  centro: { flex: 1, alignItems: 'center', paddingTop: 56, gap: 28 },
  marco: { width: LADO_MARCO, height: LADO_MARCO, alignItems: 'center', justifyContent: 'center' },
  laser: { position: 'absolute', top: '22%', left: 8, right: 8, height: 3, borderRadius: 2, backgroundColor: colores.rojoTexto },
  esquina: { position: 'absolute', width: LARGO, height: LARGO, borderColor: colores.texto },
  esqSupIzq: { top: 0, left: 0, borderTopWidth: GROSOR, borderLeftWidth: GROSOR, borderTopLeftRadius: radios.lg },
  esqSupDer: { top: 0, right: 0, borderTopWidth: GROSOR, borderRightWidth: GROSOR, borderTopRightRadius: radios.lg },
  esqInfIzq: { bottom: 0, left: 0, borderBottomWidth: GROSOR, borderLeftWidth: GROSOR, borderBottomLeftRadius: radios.lg },
  esqInfDer: { bottom: 0, right: 0, borderBottomWidth: GROSOR, borderRightWidth: GROSOR, borderBottomRightRadius: radios.lg },
  pista: { backgroundColor: 'rgba(12,13,16,0.75)', borderRadius: radios.md, paddingHorizontal: 18, paddingVertical: 12, marginHorizontal: 32 },
  centrado: { textAlign: 'center' },
  simulador: { gap: 8, alignSelf: 'stretch' },
  simuladorFila: { gap: 8, paddingHorizontal: 16 },
  chip: { minHeight: TAP_MIN, paddingHorizontal: 14, borderRadius: radios.sm, borderWidth: 1, borderColor: colores.lineaFuerte, justifyContent: 'center' },
  chipTexto: { fontFamily: fuentes.mono, color: colores.textoSecundario, fontSize: 13 },
});
