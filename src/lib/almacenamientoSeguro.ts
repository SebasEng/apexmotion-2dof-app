import AsyncStorage from '@react-native-async-storage/async-storage';
import * as aesjs from 'aes-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// Patrón LargeSecureStore de la guía de Supabase para Expo.
// SecureStore (Keystore de Android) solo acepta ~2 KB por valor y una sesión pesa más,
// así que: la clave AES-256 vive en SecureStore y la sesión CIFRADA en AsyncStorage.
// Cambio respecto a la guía: el aleatorio sale de expo-crypto (incluido en Expo Go)
// en lugar de react-native-get-random-values (módulo nativo que Expo Go no trae).

const BYTES_CLAVE = 32; // AES-256
const PREFIJO_SUPABASE = 'sb-';
// Marca conocida al inicio del texto: si al descifrar no aparece, clave y datos no corresponden
// (por ejemplo, la app se cerró entre las dos escrituras) y la entrada se descarta.
const MARCA = 'apx1:';

/** SecureStore solo admite letras, números, ".", "-" y "_" en las llaves. */
const llaveSegura = (llave: string) => llave.replace(/[^A-Za-z0-9._-]/g, '_');

async function cifrar(llave: string, valor: string): Promise<string> {
  // Clave nueva en cada escritura: el contador CTR nunca se reutiliza con la misma clave.
  const clave = Crypto.getRandomValues(new Uint8Array(BYTES_CLAVE));
  const cifrador = new aesjs.ModeOfOperation.ctr(clave, new aesjs.Counter(1));
  const bytes = cifrador.encrypt(aesjs.utils.utf8.toBytes(MARCA + valor));
  await SecureStore.setItemAsync(llaveSegura(llave), aesjs.utils.hex.fromBytes(clave));
  return aesjs.utils.hex.fromBytes(bytes);
}

async function descifrar(llave: string, cifradoHex: string): Promise<string | null> {
  const claveHex = await SecureStore.getItemAsync(llaveSegura(llave));
  if (!claveHex) return null; // Sin clave no hay forma de leerlo: se trata como sesión inexistente.
  const descifrador = new aesjs.ModeOfOperation.ctr(aesjs.utils.hex.toBytes(claveHex), new aesjs.Counter(1));
  const texto = aesjs.utils.utf8.fromBytes(descifrador.decrypt(aesjs.utils.hex.toBytes(cifradoHex)));
  if (!texto.startsWith(MARCA)) throw new Error('clave y datos no corresponden');
  return texto.slice(MARCA.length);
}

export const almacenamientoSeguro = {
  async getItem(llave: string): Promise<string | null> {
    const cifrado = await AsyncStorage.getItem(llave);
    if (!cifrado) return null;
    try {
      return await descifrar(llave, cifrado);
    } catch (e: unknown) {
      // Entrada dañada: se borra para que la app vuelva a Acceso en vez de fallar en cada arranque.
      console.warn('[almacenamiento] entrada ilegible, se descarta:', e instanceof Error ? e.message : e);
      await almacenamientoSeguro.removeItem(llave);
      return null;
    }
  },
  async setItem(llave: string, valor: string): Promise<void> {
    await AsyncStorage.setItem(llave, await cifrar(llave, valor));
  },
  async removeItem(llave: string): Promise<void> {
    await AsyncStorage.removeItem(llave);
    await SecureStore.deleteItemAsync(llaveSegura(llave));
  },
};

/** Borra todo lo que Supabase haya guardado en este dispositivo (sesión y code_verifier). */
export async function borrarDatosDeSesion(): Promise<void> {
  const llaves = await AsyncStorage.getAllKeys();
  const deSupabase = llaves.filter((l) => l.startsWith(PREFIJO_SUPABASE));
  await Promise.all(deSupabase.map((l) => almacenamientoSeguro.removeItem(l)));
}
