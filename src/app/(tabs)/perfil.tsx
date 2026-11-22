import { router } from 'expo-router';
import { Award, ChevronRight, LogOut, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo } from '@/components/ui/Texto';
import { useSesion, useUsuario } from '@/features/auth/SesionContext';
import { useEsAdmin } from '@/features/auth/useEsAdmin';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

const MS_PRESION_DEMO = 1200;

export default function Perfil() {
  const { cerrarSesion } = useSesion();
  const usuario = useUsuario();
  const esAdmin = useEsAdmin();
  const [saliendo, setSaliendo] = useState(false);

  const salir = async () => {
    if (saliendo) return;
    setSaliendo(true);
    try {
      await cerrarSesion(); // Stack.Protected regresa a Acceso al quedar sin sesión.
    } catch (e: unknown) {
      console.warn('[perfil] cerrar sesión falló', e instanceof Error ? e.name : e);
      Alert.alert('No se pudo cerrar sesión', 'Inténtalo de nuevo.');
      setSaliendo(false);
    }
  };

  return (
    <Pantalla>
      <Encabezado etiqueta="Cuenta" titulo="Perfil" conAtras={false} />
      {/* Mantener presionada la tarjeta abre el Modo demo (pantalla oculta). Solo admins: la base de datos lo exige igual. */}
      <Pressable
        onLongPress={esAdmin ? () => router.push('/demo') : undefined}
        delayLongPress={MS_PRESION_DEMO}
        accessibilityHint={esAdmin ? 'Mantén presionado para el modo demo' : undefined}>
        <Tarjeta style={estilos.usuario}>
          <Avatar usuario={usuario} />
          <View style={estilos.flex}>
            <Cuerpo style={estilos.nombre}>{usuario.nombre}</Cuerpo>
            <Cuerpo color={colores.textoSecundario} numberOfLines={1}>{usuario.correo}</Cuerpo>
          </View>
        </Tarjeta>
      </Pressable>
      {esAdmin ? <Fila icono={ShieldCheck} texto="Auditoría de privacidad" nota="Admin" onPress={() => router.push('/admin')} /> : null}
      <Fila icono={Award} texto="Créditos y licencias" onPress={() => router.push('/creditos')} />
      <Fila icono={LogOut} texto={saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'} peligro onPress={salir} />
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
