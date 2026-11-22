import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SesionProvider, useSesion } from '@/features/auth/SesionContext';
import { useFuentesApp } from '@/theme/cargarFuentes';
import { colores } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch((e: unknown) => {
  console.warn('[splash] no se pudo retener la pantalla de carga', e);
});

export default function RootLayout() {
  const { listas, error } = useFuentesApp();

  useEffect(() => {
    if (error) console.warn('[fuentes] error al cargar, se usan las del sistema', error);
  }, [error]);

  // Si las fuentes fallan, la app sigue con las del sistema en vez de quedarse en blanco.
  if (!listas && !error) return null;

  return (
    <SafeAreaProvider>
      <SesionProvider>
        <StatusBar style="light" />
        <Navegacion />
      </SesionProvider>
    </SafeAreaProvider>
  );
}

function Navegacion() {
  const { haySesion, cargando } = useSesion();

  // La pantalla de carga se quita hasta saber si hay sesión guardada: así no parpadea Acceso.
  useEffect(() => {
    if (!cargando) SplashScreen.hideAsync().catch((e: unknown) => console.warn('[splash] hideAsync falló', e));
  }, [cargando]);

  if (cargando) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.fondo }, animation: 'fade' }}>
      {/* Siempre accesible: recibe el deep link del login aunque todavía no haya sesión. */}
      <Stack.Screen name="auth/callback" />
      {/* Sin sesión solo existe Acceso; con sesión, todo lo demás. */}
      <Stack.Protected guard={!haySesion}>
        <Stack.Screen name="acceso" />
      </Stack.Protected>
      <Stack.Protected guard={haySesion}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="garage" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="pista/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="reservar" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="escaner" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="entorno" />
        <Stack.Screen name="demo" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="creditos" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="control/[cabina]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="admin" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
    </Stack>
  );
}
