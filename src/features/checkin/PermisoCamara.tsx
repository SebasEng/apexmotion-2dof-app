import type { PermissionResponse } from 'expo-camera';
import { Camera } from 'lucide-react-native';
import { Linking, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Cuerpo, Titulo } from '@/components/ui/Texto';
import { colores } from '@/theme/tokens';

type Props = { permiso: PermissionResponse; onPedir: () => void };

/** Se muestra cuando todavía no hay permiso de cámara, o cuando el usuario lo negó. */
export function PermisoCamara({ permiso, onPedir }: Props) {
  const negadoDefinitivo = !permiso.canAskAgain;
  const abrirAjustes = () => {
    Linking.openSettings().catch((e: unknown) => console.warn('[camara] no se pudo abrir Ajustes', e instanceof Error ? e.message : e));
  };

  return (
    <View style={estilos.caja}>
      <Camera size={40} color={colores.textoSecundario} />
      <Titulo tamano={28} style={estilos.centrado}>Necesitamos la cámara</Titulo>
      <Cuerpo color={colores.textoSecundario} style={estilos.centrado}>
        {negadoDefinitivo
          ? 'Negaste el permiso de cámara. Para hacer check-in, actívalo en Ajustes → Apps → Expo Go → Permisos.'
          : 'Solo se usa para leer el QR pegado en la cabina. No se toman fotos.'}
      </Cuerpo>
      {negadoDefinitivo ? <Boton texto="Abrir Ajustes" onPress={abrirAjustes} /> : <Boton texto="Permitir cámara" onPress={onPedir} />}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 28 },
  centrado: { textAlign: 'center', textTransform: 'none' },
});
