import Constants from 'expo-constants';
import { Platform, StyleSheet, Text, View } from 'react-native';

// Pantalla temporal de la fase 0: solo confirma que el proyecto corre en Expo Go.
export default function Fase0() {
  const sdk = Constants.expoConfig?.sdkVersion ?? 'desconocido';
  const entorno = Constants.executionEnvironment;

  return (
    <View style={styles.contenedor}>
      <Text style={styles.titulo}>APEXMOTION PADDOCK</Text>
      <Text style={styles.texto}>Fase 0: proyecto vacío corriendo.</Text>
      <Text style={styles.dato}>SDK {sdk} · {Platform.OS} · {entorno}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0C0D10',
    gap: 12,
    padding: 24,
  },
  titulo: { color: '#F2F3F5', fontSize: 28, fontWeight: '800', letterSpacing: 1 },
  texto: { color: '#A3A9B4', fontSize: 16 },
  dato: { color: '#FF4B4B', fontSize: 13, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
});
