import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonGoogle } from '@/components/BotonGoogle';
import { PlaceholderEscena3D } from '@/components/escena3d/PlaceholderEscena3D';
import { Cifra, Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { useSesion } from '@/features/auth/SesionContext';
import { colores } from '@/theme/tokens';

export default function Acceso() {
  const { iniciarSesion } = useSesion();
  const [cargando, setCargando] = useState(false);

  const entrar = async () => {
    setCargando(true);
    try {
      await iniciarSesion();
    } finally {
      setCargando(false);
    }
  };

  return (
    <SafeAreaView style={estilos.raiz}>
      <View style={estilos.superior}>
        <Cifra color={colores.textoSecundario} style={estilos.espaciado}>CABINA · SIM PRO</Cifra>
        <Cifra color={colores.textoSecundario}>v0.1</Cifra>
      </View>

      <PlaceholderEscena3D escena="plataforma" detalle="monoplaza girando" style={estilos.escena} />

      <View style={estilos.textos}>
        <Etiqueta>Reservas · Simulador F1</Etiqueta>
        <Titulo tamano={64}>{'ApexMotion\nPaddock'}</Titulo>
        <Cuerpo color={colores.textoSecundario} style={estilos.parrafo}>
          Reserva tu cabina, elige el circuito y entra al garage. Tu cuenta se crea sola la primera vez que entras con Google.
        </Cuerpo>
      </View>

      <View style={estilos.pie}>
        <BotonGoogle onPress={entrar} cargando={cargando} />
        <Cuerpo color={colores.textoTerciario} style={estilos.nota}>
          Al continuar aceptas el aviso de privacidad.
        </Cuerpo>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo, paddingHorizontal: 24, paddingBottom: 16 },
  superior: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12 },
  espaciado: { letterSpacing: 2.4 },
  escena: { marginVertical: 24, borderRadius: 999, maxHeight: 260 },
  textos: { gap: 10 },
  parrafo: { fontSize: 17, lineHeight: 25 },
  pie: { marginTop: 'auto', gap: 14 },
  nota: { textAlign: 'center', fontSize: 13 },
});
