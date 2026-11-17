import { router } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlaceholderEscena3D } from '@/components/escena3d/PlaceholderEscena3D';
import type { Vista } from '@/components/escena3d/tipos';
import { Boton } from '@/components/ui/Boton';
import { BotonIcono } from '@/components/ui/BotonIcono';
import { Segmentado } from '@/components/ui/Segmentado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { FICHA_TECNICA, type DatoFicha, type PestanaFicha } from '@/data/fichaTecnica';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

const VISTAS: readonly { valor: Vista; texto: string }[] = [
  { valor: 'isometrica', texto: 'Isométrica' },
  { valor: 'cenital', texto: 'Cenital' },
  { valor: 'frontal', texto: 'Frontal' },
  { valor: 'lateral', texto: 'Lateral' },
  { valor: 'trasera', texto: 'Trasera' },
  { valor: 'cabina', texto: 'Cabina' },
];

const PESTANAS: readonly { valor: PestanaFicha; texto: string }[] = [
  { valor: 'motor', texto: 'Motor' },
  { valor: 'chasis', texto: 'Chasis' },
  { valor: 'aero', texto: 'Aero' },
];

export default function Garage() {
  const [vista, setVista] = useState<Vista>('isometrica');
  const [pestana, setPestana] = useState<PestanaFicha>('motor');
  const seccion = FICHA_TECNICA[pestana];

  return (
    <SafeAreaView edges={['top']} style={estilos.raiz}>
      <View style={estilos.escena}>
        <PlaceholderEscena3D escena="garage" detalle={vista} style={estilos.escenaCaja} />
        <BotonIcono icono={ArrowLeft} etiqueta="Regresar" onPress={() => router.back()} style={estilos.atras} />
        <Cifra color={colores.textoSecundario} style={estilos.box}>BOX 02</Cifra>
      </View>
      <SelectorVista vista={vista} onCambio={setVista} />
      <ScrollView contentContainerStyle={estilos.contenido} showsVerticalScrollIndicator={false}>
        <Etiqueta>Garage · Ficha técnica</Etiqueta>
        <View style={estilos.filaTitulo}>
          <Titulo tamano={44} style={estilos.flex}>{'Monoplaza\n’26'}</Titulo>
          <View style={estilos.sello}>
            <Cuerpo color={colores.textoSecundario} style={estilos.selloTexto}>Valores de referencia (ficticios)</Cuerpo>
          </View>
        </View>
        <Segmentado opciones={PESTANAS} valor={pestana} onCambio={setPestana} />
        <View style={estilos.rejilla}>
          {seccion.datos.map((d) => (
            <CeldaDato key={d.etiqueta} dato={d} />
          ))}
        </View>
        <View style={estilos.destacado}>
          {seccion.destacados.map((d) => (
            <View key={d.etiqueta} style={estilos.flex}>
              <Cuerpo color={colores.amarillo}>{d.etiqueta}</Cuerpo>
              <Cifra color={colores.amarillo} style={estilos.cifraGrande}>{d.valor}</Cifra>
            </View>
          ))}
        </View>
        <Boton texto="Elegir pista" iconoDer={ArrowRight} onPress={() => router.navigate('/pistas')} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SelectorVista({ vista, onCambio }: { vista: Vista; onCambio: (v: Vista) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.vistas}>
      {VISTAS.map((v) => {
        const activa = v.valor === vista;
        return (
          <Pressable
            key={v.valor}
            accessibilityRole="button"
            accessibilityState={{ selected: activa }}
            accessibilityLabel={`Vista ${v.texto}`}
            onPress={() => onCambio(v.valor)}
            style={[estilos.vista, activa && estilos.vistaActiva]}>
            <Text style={[estilos.vistaTexto, activa && estilos.vistaTextoActiva]}>{v.texto}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function CeldaDato({ dato }: { dato: DatoFicha }) {
  return (
    <Tarjeta radio={radios.lg} style={estilos.celda}>
      <Cuerpo color={colores.textoSecundario}>{dato.etiqueta}</Cuerpo>
      <Titulo tamano={26} style={estilos.valor}>{dato.valor}</Titulo>
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  escena: { height: 300 },
  escenaCaja: { borderRadius: 0, borderWidth: 0 },
  atras: { position: 'absolute', top: 12, left: 16 },
  box: { position: 'absolute', top: 24, right: 20, letterSpacing: 2.4 },
  vistas: { gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  vista: {
    minHeight: TAP_MIN,
    paddingHorizontal: 16,
    borderRadius: radios.sm,
    borderWidth: 1,
    borderColor: colores.lineaFuerte,
    justifyContent: 'center',
  },
  vistaActiva: { backgroundColor: colores.rojo, borderColor: colores.rojo },
  vistaTexto: { fontFamily: fuentes.mono, fontSize: 14, color: colores.textoSecundario },
  vistaTextoActiva: { color: colores.blanco },
  contenido: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
  filaTitulo: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  flex: { flex: 1 },
  sello: { borderWidth: 1, borderColor: colores.lineaFuerte, borderRadius: radios.sm, paddingHorizontal: 12, paddingVertical: 8, maxWidth: 160 },
  selloTexto: { fontSize: 13, lineHeight: 17 },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  celda: { width: '48%', flexGrow: 1, gap: 16, minHeight: 116, justifyContent: 'space-between' },
  valor: { textTransform: 'none', fontFamily: fuentes.tituloBold },
  destacado: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colores.amarilloBorde,
    backgroundColor: colores.amarilloTinte,
  },
  cifraGrande: { fontSize: 22, marginTop: 4 },
});
