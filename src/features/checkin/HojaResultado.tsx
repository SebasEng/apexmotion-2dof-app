import { router } from 'expo-router';
import { Check, TriangleAlert, X } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '@/components/ui/Boton';
import { Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { presentarEstado, type EstadoCheckin } from '@/features/checkin/estados';
import { colores, radios } from '@/theme/tokens';

type Props = { estado: EstadoCheckin; cabinaId: string; onReintentar: () => void };

const TONOS = {
  exito: { color: colores.verde, fondo: colores.verdeTinte, Icono: Check },
  aviso: { color: colores.amarillo, fondo: colores.amarilloTinte, Icono: TriangleAlert },
  error: { color: colores.rojoTexto, fondo: colores.rojoTinte, Icono: X },
} as const;

/** Hoja inferior del escáner con el resultado del check-in. */
export function HojaResultado({ estado, cabinaId, onReintentar }: Props) {
  const { bottom } = useSafeAreaInsets();
  const p = presentarEstado(estado, cabinaId);
  const tono = TONOS[p.tono];
  const Icono = tono.Icono;

  return (
    <View style={[estilos.hoja, { paddingBottom: Math.max(bottom, 16) + 8 }]} accessibilityLiveRegion="polite">
      <View style={estilos.asa} />
      <View style={estilos.fila}>
        <View style={[estilos.icono, { backgroundColor: tono.fondo }]}>
          <Icono size={30} color={tono.color} />
        </View>
        <View style={estilos.textos}>
          <Etiqueta color={tono.color}>{p.etiqueta}</Etiqueta>
          <Titulo tamano={30} style={estilos.sinMayus}>{p.titulo}</Titulo>
          <Cuerpo color={colores.textoSecundario}>{p.texto}</Cuerpo>
        </View>
      </View>
      {estado === 'valido' ? (
        <Boton texto="Ver mi entorno" onPress={() => router.replace({ pathname: '/entorno', params: { cabina: cabinaId } })} />
      ) : (
        <Boton texto="Escanear otro QR" variante="contorno" onPress={onReintentar} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  hoja: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colores.superficieAlta,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: colores.linea,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 18,
  },
  asa: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colores.lineaFuerte },
  fila: { flexDirection: 'row', gap: 14 },
  icono: { width: 56, height: 56, borderRadius: radios.md, alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1, gap: 4 },
  sinMayus: { textTransform: 'none' },
});
