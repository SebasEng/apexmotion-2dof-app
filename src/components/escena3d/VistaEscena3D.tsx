// Lado NATIVO del túnel 3D: monta el DOM component y valida todo lo que regresa por las acciones.
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { ESTADO_INICIAL, fpsValido, registrarLectura, type EstadoCalidad } from '@/components/escena3d/calidad';
import Escena3D from '@/components/escena3d/Escena3D';
import type { Calidad, Vista } from '@/components/escena3d/tipos';
import { Cuerpo } from '@/components/ui/Texto';
import { colores, fuentes } from '@/theme/tokens';

/** `interactiva`: recibe toques para girar la cámara (si no, el WebView no se traga el scroll). */
type Props = {
  vista?: Vista;
  cabeceo?: number;
  alabeo?: number;
  enMovimiento?: boolean;
  interactiva?: boolean;
  style?: StyleProp<ViewStyle>;
};

const LARGO_MAX_ERROR = 200;
const MS_MAXIMO_CARGA = 15_000;

// Última calidad estable del dispositivo: la siguiente visita arranca ahí en vez de volver a 'alta'
// (evita repetir en cada pantalla el ciclo "alta → lento → bajar → recrear el Canvas").
let calidadRecordada: Calidad = ESTADO_INICIAL.calidad;

/**
 * La escena solo existe mientras la pantalla está enfocada: al irse a otra el WebView se desmonta y libera su contexto WebGL, así no compiten dos escenas por la GPU.
 */
export function VistaEscena3D({ style, interactiva = false, ...props }: Props) {
  const enFoco = useIsFocused();
  return (
    <View
      style={[estilos.caja, style]}
      pointerEvents={interactiva ? 'auto' : 'none'}
      accessible
      accessibilityLabel={interactiva ? 'Vista 3D del chasis del simulador. Desliza para girar y pellizca para acercar.' : 'Vista 3D del chasis del simulador'}>
      {enFoco ? <EscenaMontada {...props} /> : null}
    </View>
  );
}

function EscenaMontada({ vista = 'isometrica', cabeceo = 0, alabeo = 0, enMovimiento = false }: Omit<Props, 'style' | 'interactiva'>) {
  const [calidad, setCalidad] = useState<EstadoCalidad>(() => ({ ...ESTADO_INICIAL, calidad: calidadRecordada }));
  const [listo, setListo] = useState(false);
  const [agotado, setAgotado] = useState(false);
  const [fps, setFps] = useState<number | null>(null);

  // Si el WebView nunca avisa (sin WebGL, bundle roto), no se queda el spinner para siempre.
  useEffect(() => {
    const t = setTimeout(() => setAgotado(true), MS_MAXIMO_CARGA);
    return () => clearTimeout(t);
  }, []);

  // Acciones nativas: lo que llega del WebView es dato externo y se valida antes de usarse.
  const alListo = async () => setListo(true);
  const alFps = async (valor: unknown) => {
    if (!fpsValido(valor)) return;
    setFps(valor);
    setCalidad((e) => {
      const siguiente = registrarLectura(e, valor);
      calidadRecordada = siguiente.calidad;
      return siguiente;
    });
  };
  const alError = async (mensaje: unknown) => {
    const texto = typeof mensaje === 'string' ? mensaje.slice(0, LARGO_MAX_ERROR) : 'error desconocido';
    console.warn('[escena3d] falló la escena; se muestra el respaldo:', texto);
    setListo(true);
  };

  return (
    <>
      <Escena3D
        vista={vista}
        cabeceo={cabeceo}
        alabeo={alabeo}
        enMovimiento={enMovimiento}
        calidad={calidad.calidad}
        onListo={alListo}
        onFps={alFps}
        onError={alError}
        dom={{ style: estilos.web, scrollEnabled: false, bounces: false }}
      />
      {listo ? null : (
        <View style={[StyleSheet.absoluteFill, estilos.cargando]} pointerEvents="none">
          {agotado ? <Cuerpo color={colores.textoSecundario}>Escena 3D no disponible</Cuerpo> : <ActivityIndicator color={colores.rojoTexto} />}
        </View>
      )}
      {__DEV__ && fps !== null ? (
        <Text style={estilos.fps} pointerEvents="none">{`${fps} fps · ${calidad.calidad}`}</Text>
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  caja: { flex: 1, overflow: 'hidden', backgroundColor: colores.fondo },
  web: { flex: 1, backgroundColor: colores.fondo },
  cargando: { alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo },
  fps: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(12,13,16,0.75)',
    color: colores.verde,
    fontFamily: fuentes.mono,
    fontSize: 11,
  },
});
