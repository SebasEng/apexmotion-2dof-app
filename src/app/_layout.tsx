import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const FONDO = '#0C0D10';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: FONDO } }} />
    </>
  );
}
