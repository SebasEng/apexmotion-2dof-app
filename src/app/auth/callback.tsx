import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton } from '@/components/ui/Boton';
import { Cuerpo, Etiqueta } from '@/components/ui/Texto';
import { mensajeError } from '@/features/auth/errores';
import { procesarRetorno } from '@/features/auth/oauth';
import { useSesion } from '@/features/auth/SesionContext';
import { colores } from '@/theme/tokens';

const MS_LIMITE = 8000;

/**
 * Red de seguridad del login en Android: si la app se abre por el deep link
 * exp://…/--/auth/callback?code=…, esta pantalla termina el intercambio.
 * El intercambio es idempotente (ver oauth.ts), así que no importa si el navegador también lo hizo.
 * La navegación depende del ESTADO de sesión (no del resultado de la promesa): así no se intenta
 * entrar a (tabs) antes de que Stack.Protected sepa que ya hay sesión.
 */
export default function Callback() {
  const { haySesion } = useSesion();
  const { code, error, error_description } = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    procesarRetorno({ code, error, error_description }).then((r) => {
      if (vigente && !r.ok) setMensaje(mensajeError(r.error));
    });
    // Salida garantizada: si en unos segundos no hay sesión ni error, se ofrece volver.
    const limite = setTimeout(() => vigente && setMensaje((m) => m ?? mensajeError('desconocido')), MS_LIMITE);
    return () => {
      vigente = false;
      clearTimeout(limite);
    };
  }, [code, error, error_description]);

  if (haySesion) return <Redirect href="/(tabs)" />;

  return (
    <SafeAreaView style={estilos.raiz}>
      {mensaje ? (
        <View style={estilos.caja}>
          <Etiqueta>Inicio de sesión</Etiqueta>
          <Cuerpo>{mensaje}</Cuerpo>
          <Boton texto="Volver" onPress={() => router.replace('/acceso')} />
        </View>
      ) : (
        <View style={estilos.caja}>
          <ActivityIndicator color={colores.rojoTexto} size="large" />
          <Cuerpo color={colores.textoSecundario} style={estilos.centrado}>Terminando el inicio de sesión…</Cuerpo>
        </View>
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo, justifyContent: 'center', padding: 24 },
  caja: { gap: 16 },
  centrado: { textAlign: 'center' },
});
