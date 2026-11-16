import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { BotonIcono } from '@/components/ui/BotonIcono';
import { Etiqueta, Titulo } from '@/components/ui/Texto';

type Props = { etiqueta: string; titulo: string; conAtras?: boolean };

/** Encabezado de pantalla interna: botón atrás + etiqueta roja + título. */
export function Encabezado({ etiqueta, titulo, conAtras = true }: Props) {
  return (
    <View style={estilos.fila}>
      {conAtras ? <BotonIcono icono={ArrowLeft} etiqueta="Regresar" onPress={() => router.back()} /> : null}
      <View style={estilos.textos}>
        <Etiqueta>{etiqueta}</Etiqueta>
        <Titulo tamano={34}>{titulo}</Titulo>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  textos: { flex: 1, gap: 2 },
});
