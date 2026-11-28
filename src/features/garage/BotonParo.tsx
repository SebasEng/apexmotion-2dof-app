import { OctagonX, RotateCcw } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';

import { Cuerpo } from '@/components/ui/Texto';
import type { EstadoParo } from '@/features/garage/estadoGarage';
import { colores, fuentes, radios } from '@/theme/tokens';

/** Reanudar exige mantener presionado: nunca se quita el paro con un toque accidental (RF-17). */
export const MS_MANTENER_REANUDAR = 2000;

/** `puedeReanudar = false` oculta "Reanudar" (seta presionada: el firmware lo rechazaría). */
type Props = { estado: EstadoParo; conEnlace: boolean; puedeReanudar?: boolean; onParo: () => void; onReanudar: () => void };

const TEXTOS: Record<EstadoParo, { titulo: string; nota: string }> = {
  libre: { titulo: 'PARO REMOTO', nota: 'Un toque detiene el simulador. La seta física siempre tiene prioridad.' },
  enviando: { titulo: 'ENVIANDO PARO…', nota: 'Esperando que la telemetría lo confirme.' },
  confirmado: { titulo: 'SIMULADOR DETENIDO', nota: 'Confirmado por la telemetría.' },
  sin_confirmar: { titulo: 'PARO SIN CONFIRMAR', nota: 'No llegó confirmación. Usa la seta física ahora y toca para reenviar.' },
};

/** Paro remoto por software (RF-16): visible siempre, un toque, sin diálogo de confirmación. No sustituye la seta física. */
export function BotonParo({ estado, conEnlace, puedeReanudar = true, onParo, onReanudar }: Props) {
  if (!conEnlace) {
    return (
      <View style={[estilos.boton, estilos.sinEnlace]} accessibilityRole="alert">
        <OctagonX size={28} color={colores.textoSecundario} />
        <View style={estilos.flex}>
          <Text style={[estilos.titulo, { color: colores.textoSecundario }]}>SIN ENLACE</Text>
          <Cuerpo color={colores.textoSecundario} style={estilos.nota}>El paro remoto no llega. Usa la seta física del simulador.</Cuerpo>
        </View>
      </View>
    );
  }

  const t = TEXTOS[estado];
  const tocarParo = () => {
    Vibration.vibrate(60);
    onParo();
  };

  return (
    <View style={estilos.grupo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Paro remoto del simulador"
        accessibilityHint="Un toque detiene el simulador"
        onPress={tocarParo}
        style={({ pressed }) => [estilos.boton, estado === 'confirmado' ? estilos.detenido : estilos.activo, pressed && estilos.presionado]}>
        <OctagonX size={32} color={colores.blanco} />
        <View style={estilos.flex}>
          <Text style={estilos.titulo}>{t.titulo}</Text>
          <Cuerpo color={colores.blanco} style={estilos.nota}>{t.nota}</Cuerpo>
        </View>
      </Pressable>
      {estado === 'confirmado' && puedeReanudar ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reanudar"
          accessibilityHint="Mantén presionado dos segundos para quitar el paro remoto"
          delayLongPress={MS_MANTENER_REANUDAR}
          onLongPress={() => {
            Vibration.vibrate([0, 40, 60, 40]);
            onReanudar();
          }}
          style={({ pressed }) => [estilos.reanudar, pressed && estilos.reanudarPresionado]}>
          <RotateCcw size={20} color={colores.texto} />
          <Text style={estilos.reanudarTexto}>Mantén 2 s para quitar el paro remoto</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 10 },
  flex: { flex: 1, gap: 2 },
  boton: { minHeight: 84, borderRadius: radios.xl, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12 },
  activo: { backgroundColor: colores.rojo },
  detenido: { backgroundColor: '#7A0000' },
  presionado: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  sinEnlace: { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.lineaFuerte },
  titulo: { fontFamily: fuentes.titulo, fontSize: 26, color: colores.blanco, letterSpacing: 1 },
  nota: { fontSize: 13, lineHeight: 17 },
  reanudar: {
    minHeight: 52,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colores.lineaFuerte,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  reanudarPresionado: { backgroundColor: colores.superficie },
  reanudarTexto: { fontFamily: fuentes.cuerpoSemi, fontSize: 15, color: colores.texto },
});
