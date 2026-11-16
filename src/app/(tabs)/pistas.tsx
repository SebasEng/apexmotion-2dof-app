import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Bandera } from '@/components/Bandera';
import { TrazadoPista } from '@/components/TrazadoPista';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { formatoKm, PISTAS, type Pista, type Region } from '@/data/pistas';
import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

type Filtro = 'todas' | Region;

const FILTROS: readonly { valor: Filtro; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'america', texto: 'América' },
  { valor: 'europa', texto: 'Europa' },
  { valor: 'asia', texto: 'Asia' },
];

const sinAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Pistas() {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [elegida, setElegida] = useState(PISTAS[0].id);

  const visibles = useMemo(() => {
    const q = sinAcentos(busqueda.trim());
    return PISTAS.filter((p) => (filtro === 'todas' || p.region === filtro) && (!q || sinAcentos(`${p.nombre} ${p.pais}`).includes(q)));
  }, [busqueda, filtro]);

  const abrir = (id: string) => {
    setElegida(id);
    router.push({ pathname: '/pista/[id]', params: { id } });
  };

  return (
    <Pantalla>
      <Encabezado etiqueta="Calendario" titulo="Elige tu pista" conAtras={false} />
      <View style={estilos.busqueda}>
        <Cuerpo color={colores.textoSecundario}>Buscar pista o país</Cuerpo>
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Ej. Monza, Japón…"
          placeholderTextColor={colores.textoTerciario}
          style={estilos.input}
          maxLength={40}
          accessibilityLabel="Buscar pista o país"
        />
      </View>
      <View style={estilos.filtros}>
        {FILTROS.map((f) => (
          <Chip key={f.valor} texto={f.texto} activo={filtro === f.valor} onPress={() => setFiltro(f.valor)} />
        ))}
      </View>
      {visibles.map((p) => (
        <FilaPista key={p.id} pista={p} elegida={p.id === elegida} onPress={() => abrir(p.id)} />
      ))}
      {visibles.length === 0 ? <Cuerpo color={colores.textoSecundario}>No hay pistas con ese nombre.</Cuerpo> : null}
      <Cuerpo color={colores.textoTerciario} style={estilos.nota}>
        Trazados simplificados de bacinger/f1-circuits, © 2019-2025 Tomislav Bacinger, licencia MIT.
      </Cuerpo>
    </Pantalla>
  );
}

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: activo }} onPress={onPress} style={[estilos.chip, activo && estilos.chipActivo]}>
      <Text style={[estilos.chipTexto, activo && estilos.chipTextoActivo]}>{texto}</Text>
    </Pressable>
  );
}

function FilaPista({ pista, elegida, onPress }: { pista: Pista; elegida: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${pista.nombre}, ${pista.pais}`}
      onPress={onPress}
      style={({ pressed }) => [estilos.fila, elegida && estilos.filaElegida, pressed && { opacity: 0.75 }]}>
      <View style={estilos.miniatura}>
        <TrazadoPista pistaId={pista.id} ancho={92} color={elegida ? colores.rojoTexto : colores.texto} />
      </View>
      <View style={estilos.flex}>
        <View style={estilos.pais}>
          <Bandera codigo={pista.codigoPais} ancho={30} />
          <Cuerpo color={colores.textoSecundario}>{pista.pais}</Cuerpo>
        </View>
        <Cuerpo style={estilos.nombre}>{pista.nombre}</Cuerpo>
        <Cifra color={colores.textoSecundario}>{`${formatoKm(pista.longitudKm)} · ${pista.vueltas} vueltas`}</Cifra>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  busqueda: { gap: 8 },
  input: {
    minHeight: TAP_MIN + 12,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.superficie,
    paddingHorizontal: 16,
    color: colores.texto,
    fontFamily: fuentes.cuerpo,
    fontSize: 17,
  },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    minHeight: TAP_MIN,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.lineaFuerte,
    justifyContent: 'center',
  },
  chipActivo: { backgroundColor: colores.texto, borderColor: colores.texto },
  chipTexto: { fontFamily: fuentes.cuerpoMedio, fontSize: 16, color: colores.texto },
  chipTextoActivo: { color: colores.fondo, fontFamily: fuentes.cuerpoSemi },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: radios.xl,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.superficie,
  },
  filaElegida: { borderColor: colores.rojo, backgroundColor: colores.rojoTinte },
  miniatura: { width: 100, alignItems: 'center' },
  flex: { flex: 1, gap: 4 },
  pais: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: { fontFamily: fuentes.cuerpoSemi, fontSize: 18 },
  nota: { textAlign: 'center', fontSize: 13 },
});
