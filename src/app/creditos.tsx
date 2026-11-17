import { ExternalLink } from 'lucide-react-native';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo, Etiqueta } from '@/components/ui/Texto';
import { CREDITO_MODELO, OTROS_CREDITOS, type Credito } from '@/data/creditos';
import { colores, fuentes, TAP_MIN } from '@/theme/tokens';

export default function Creditos() {
  return (
    <Pantalla>
      <Encabezado etiqueta="Atribuciones" titulo="Créditos" />
      <Etiqueta color={colores.amarillo}>Modelo 3D · CC BY 4.0</Etiqueta>
      <TarjetaCredito credito={CREDITO_MODELO} destacada />
      <Etiqueta color={colores.textoSecundario}>Otros recursos</Etiqueta>
      {OTROS_CREDITOS.map((c) => (
        <TarjetaCredito key={c.titulo} credito={c} />
      ))}
    </Pantalla>
  );
}

function TarjetaCredito({ credito, destacada }: { credito: Credito; destacada?: boolean }) {
  return (
    <Tarjeta style={[estilos.tarjeta, destacada && estilos.destacada]}>
      <Cuerpo style={estilos.titulo}>{credito.titulo}</Cuerpo>
      <Cuerpo color={colores.textoSecundario}>{`Autor: ${credito.autor}`}</Cuerpo>
      <Cuerpo color={colores.textoSecundario}>{`Licencia: ${credito.licencia}`}</Cuerpo>
      {credito.notas?.map((n) => (
        <Cuerpo key={n} color={colores.textoTerciario} style={estilos.nota}>{n}</Cuerpo>
      ))}
      <View style={estilos.enlaces}>
        {credito.enlaceObra ? <Enlace texto="Ver la obra" url={credito.enlaceObra} /> : null}
        {credito.enlaceLicencia ? <Enlace texto="Ver la licencia" url={credito.enlaceLicencia} /> : null}
      </View>
    </Tarjeta>
  );
}

function Enlace({ texto, url }: { texto: string; url: string }) {
  const abrir = () => {
    Linking.openURL(url).catch((e: unknown) => console.warn('[creditos] no se pudo abrir el enlace', e instanceof Error ? e.message : e));
  };
  return (
    <Pressable accessibilityRole="link" accessibilityHint={url} onPress={abrir} style={estilos.enlace}>
      <View style={estilos.flex}>
        <Text style={estilos.enlaceTexto}>{texto}</Text>
        <Text style={estilos.url} numberOfLines={2}>{url}</Text>
      </View>
      <ExternalLink size={16} color={colores.rojoTexto} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: 6 },
  destacada: { borderColor: colores.amarilloBorde },
  titulo: { fontFamily: fuentes.cuerpoSemi, fontSize: 16 },
  nota: { fontSize: 13, lineHeight: 18 },
  enlaces: { gap: 4 },
  flex: { flex: 1 },
  url: { fontFamily: fuentes.mono, color: colores.textoTerciario, fontSize: 11 },
  enlace: { minHeight: TAP_MIN, flexDirection: 'row', alignItems: 'center', gap: 10 },
  enlaceTexto: { fontFamily: fuentes.cuerpoSemi, color: colores.rojoTexto, fontSize: 15 },
});
