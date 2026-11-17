import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Usuario } from '@/features/auth/usuario';
import { colores, fuentes } from '@/theme/tokens';

const LADO = 58;

/** Foto de Google con borde rojo; si no hay foto o falla, muestra las iniciales. */
export function Avatar({ usuario }: { usuario: Usuario }) {
  const [fallo, setFallo] = useState(false);
  const conFoto = usuario.avatarUrl !== null && !fallo;
  return (
    <View style={estilos.marco} accessibilityLabel={`Foto de ${usuario.nombre}`}>
      {conFoto ? (
        <Image source={{ uri: usuario.avatarUrl ?? undefined }} style={estilos.foto} onError={() => setFallo(true)} />
      ) : (
        <Text style={estilos.iniciales}>{usuario.iniciales}</Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: {
    width: LADO,
    height: LADO,
    borderRadius: LADO / 2,
    borderWidth: 3,
    borderColor: colores.rojo,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  foto: { width: '100%', height: '100%' },
  iniciales: { fontFamily: fuentes.cuerpoBold, color: colores.texto, fontSize: 18 },
});
