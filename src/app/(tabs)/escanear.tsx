import { Redirect } from 'expo-router';

// La pestaña central nunca se muestra: su botón abre /escaner a pantalla completa.
// Si alguien llega aquí por un enlace, lo mandamos al escáner.
export default function Escanear() {
  return <Redirect href="/escaner" />;
}
