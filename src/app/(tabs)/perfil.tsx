import { Award, ChevronRight, FlaskConical, LogOut, type LucideIcon } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo } from '@/components/ui/Texto';
import { USUARIO_SIMULADO } from '@/data/simulados';
import { useSesion } from '@/features/auth/SesionContext';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

export default function Perfil() {
  const { cerrarSesion } = useSesion();

  const salir = () => {
    cerrarSesion().catch((e: unknown) => {
      console.warn('[perfil] cerrar sesión falló', e);
      Alert.alert('No se pudo cerrar sesión', 'Inténtalo de nuevo.');
    });
  };

  return (
    <Pantalla>
      <Encabezado etiqueta="Cuenta" titulo="Perfil" conAtras={false} />
      <Tarjeta style={estilos.usuario}>
        <View style={estilos.avatar}>
          <Text style={estilos.iniciales}>{USUARIO_SIMULADO.iniciales}</Text>
        </View>
        <View style={estilos.flex}>
          <Cuerpo style={estilos.nombre}>{USUARIO_SIMULADO.nombre}</Cuerpo>
          <Cuerpo color={colores.textoSecundario}>{USUARIO_SIMULADO.correo}</Cuerpo>
        </View>
      </Tarjeta>
      <Fila icono={Award} texto="Créditos y licencias" nota="Fase 5" onPress={() => Alert.alert('Créditos', 'Disponible en la fase 5.')} />
      <Fila icono={FlaskConical} texto="Modo demo" nota="Fase 4" onPress={() => Alert.alert('Modo demo', 'Disponible en la fase 4.')} />
      <Fila icono={LogOut} texto="Cerrar sesión" peligro onPress={salir} />
    </Pantalla>
  );
}

type FilaProps = { icono: LucideIcon; texto: string; nota?: string; peligro?: boolean; onPress: () => void };

function Fila({ icono: Icono, texto, nota, peligro, onPress }: FilaProps) {
  const color = peligro ? colores.rojoTexto : colores.texto;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [estilos.fila, pressed && { opacity: 0.7 }]}>
      <Icono size={22} color={color} />
      <Text style={[estilos.filaTexto, { color }]}>{texto}</Text>
      {nota ? <Cuerpo color={colores.textoTerciario}>{nota}</Cuerpo> : null}
      <ChevronRight size={20} color={colores.textoTerciario} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  usuario: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: colores.rojo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iniciales: { fontFamily: fuentes.cuerpoBold, color: colores.texto, fontSize: 18 },
  flex: { flex: 1 },
  nombre: { fontFamily: fuentes.cuerpoSemi, fontSize: 18 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: TAP_MIN + 12,
    paddingHorizontal: 16,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.superficie,
  },
  filaTexto: { flex: 1, fontFamily: fuentes.cuerpoSemi, fontSize: 16 },
});
