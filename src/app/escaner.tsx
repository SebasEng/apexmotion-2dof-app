import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useIsFocused } from 'expo-router';
import { Flashlight, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonIcono } from '@/components/ui/BotonIcono';
import { Boton } from '@/components/ui/Boton';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { HojaResultado } from '@/features/checkin/HojaResultado';
import { PermisoCamara } from '@/features/checkin/PermisoCamara';
import type { RespuestaCheckin } from '@/features/checkin/protocolo';
import { useEscaneoUnico } from '@/features/checkin/useEscaneoUnico';
import { colores, radios } from '@/theme/tokens';

const LADO_MARCO = 240;

// Proyecto final: un check-in válido abre directamente la mesa de control del garage de esa cabina.
function irAlEntorno(r: RespuestaCheckin) {
  if (r.estado !== 'valido') return;
  router.replace({ pathname: '/control/[cabina]', params: { cabina: r.cabina_id } });
}

export default function Escaner() {
  const [permiso, pedirPermiso, consultarPermiso] = useCameraPermissions();
  const [linterna, setLinterna] = useState(false);

  // Al volver de Ajustes la app regresa a 'active': se vuelve a consultar el permiso.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estadoApp) => {
      if (estadoApp === 'active') {
        consultarPermiso().catch((e: unknown) => console.warn('[camara] no se pudo consultar el permiso', e instanceof Error ? e.message : e));
      }
    });
    return () => sub.remove();
  }, [consultarPermiso]);
  const enFoco = useIsFocused();
  const { estado, alDetectar, reiniciar } = useEscaneoUnico();
  const buscando = estado.fase === 'buscando';

  return (
    <SafeAreaView style={estilos.raiz}>
      {/* La cámara solo existe con la pantalla enfocada: al salir se desmonta y se libera. */}
      {permiso?.granted && enFoco ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={linterna}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={buscando ? ({ data }) => void alDetectar(data) : undefined}
        />
      ) : null}

      <View style={estilos.superior}>
        <BotonIcono icono={X} etiqueta="Cerrar escáner" redondo onPress={() => router.back()} />
        <View style={estilos.pildora}>
          <Cifra style={estilos.pildoraTexto}>CHECK-IN DE CABINA</Cifra>
        </View>
        <BotonIcono icono={Flashlight} etiqueta="Linterna" redondo activo={linterna} onPress={() => setLinterna((v) => !v)} />
      </View>

      {!permiso ? <ActivityIndicator color={colores.rojoTexto} style={estilos.flex} /> : null}
      {permiso && !permiso.granted ? <PermisoCamara permiso={permiso} onPedir={() => void pedirPermiso()} /> : null}
      {permiso?.granted ? <Visor verificando={estado.fase === 'verificando'} /> : null}

      {estado.fase === 'resultado' ? (
        <HojaResultado respuesta={estado.respuesta} onReintentar={reiniciar} onContinuar={() => irAlEntorno(estado.respuesta)} />
      ) : null}
      {estado.fase === 'error' ? (
        <View style={estilos.error}>
          <Cuerpo color={colores.rojoTexto}>{estado.mensaje}</Cuerpo>
          <Boton texto="Intentar de nuevo" variante="contorno" onPress={reiniciar} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function Visor({ verificando }: { verificando: boolean }) {
  return (
    <View style={estilos.centro} pointerEvents="none">
      <View style={estilos.marco}>
        <View style={[estilos.esquina, estilos.esqSupIzq]} />
        <View style={[estilos.esquina, estilos.esqSupDer]} />
        <View style={[estilos.esquina, estilos.esqInfIzq]} />
        <View style={[estilos.esquina, estilos.esqInfDer]} />
        {verificando ? <ActivityIndicator color={colores.texto} size="large" /> : <View style={estilos.laser} />}
      </View>
      <View style={estilos.pista}>
        <Cuerpo style={estilos.centrado}>{verificando ? 'Verificando QR…' : 'Apunta al QR pegado en la cabina del simulador'}</Cuerpo>
      </View>
    </View>
  );
}

const GROSOR = 4;
const LARGO = 44;

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondoVisor },
  flex: { flex: 1 },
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
  error: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 40,
    gap: 12,
    padding: 16,
    borderRadius: radios.lg,
    backgroundColor: colores.superficieAlta,
    borderWidth: 1,
    borderColor: colores.rojo,
  },
});
