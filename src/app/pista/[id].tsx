import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Bandera } from '@/components/Bandera';
import { VistaEscena3D } from '@/components/escena3d/VistaEscena3D';
import { COLORES_SECTOR, TrazadoPista } from '@/components/TrazadoPista';
import { Boton } from '@/components/ui/Boton';
import { BotonIcono } from '@/components/ui/BotonIcono';
import { MARGEN_PANTALLA, Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { buscarPista, formatoKm, type Pista } from '@/data/pistas';
import { colores, fuentes } from '@/theme/tokens';

export default function DetallePista() {
  const { id } = useLocalSearchParams<{ id: string | string[] }>();
  // Un deep link raro puede traer el parámetro como arreglo; se toma solo el primero.
  const pista = buscarPista(Array.isArray(id) ? id[0] : id);

  if (!pista) {
    return (
      <Pantalla>
        <BotonIcono icono={ArrowLeft} etiqueta="Regresar" onPress={() => router.back()} />
        <Cuerpo>No encontramos esa pista.</Cuerpo>
      </Pantalla>
    );
  }

  return (
    <Pantalla
      pie={
        <Boton
          texto="Reservar cabina en esta pista"
          iconoDer={ArrowRight}
          onPress={() => router.push({ pathname: '/reservar', params: { pista: pista.id } })}
        />
      }>
      <View style={estilos.superior}>
        <BotonIcono icono={ArrowLeft} etiqueta="Regresar" onPress={() => router.back()} />
        <Bandera codigo={pista.codigoPais} ancho={84} />
      </View>
      <View style={estilos.gapChico}>
        <Etiqueta>{`${pista.ciudad} · ${pista.pais}`}</Etiqueta>
        <Titulo tamano={40}>{pista.nombre}</Titulo>
      </View>
      <MapaSectores pista={pista} />
      <Datos pista={pista} />
      <Tarjeta style={estilos.gapChico}>
        <View style={estilos.filaEntre}>
          <Etiqueta color={colores.textoSecundario}>Pit lane · Salida del garage</Etiqueta>
          <Etiqueta color={colores.verde}>Listo</Etiqueta>
        </View>
        <VistaEscena3D escena="pitlane" style={estilos.pitlane} />
      </Tarjeta>
    </Pantalla>
  );
}

function MapaSectores({ pista }: { pista: Pista }) {
  const { width } = useWindowDimensions();
  const ancho = width - MARGEN_PANTALLA * 2 - 34;
  return (
    <Tarjeta style={estilos.gapChico}>
      <TrazadoPista pistaId={pista.id} ancho={ancho} modo="sectores" />
      <View style={estilos.leyenda}>
        {COLORES_SECTOR.map((c, i) => (
          <View key={c} style={estilos.itemLeyenda}>
            <View style={[estilos.raya, { backgroundColor: c }]} />
            <Cifra color={colores.textoSecundario}>{`S${i + 1}`}</Cifra>
          </View>
        ))}
      </View>
    </Tarjeta>
  );
}

function Datos({ pista }: { pista: Pista }) {
  const datos = [
    { etiqueta: 'Longitud', valor: formatoKm(pista.longitudKm) },
    { etiqueta: 'Vueltas', valor: String(pista.vueltas) },
    { etiqueta: 'Curvas', valor: String(pista.curvas) },
  ];
  return (
    <View style={estilos.datos}>
      {datos.map((d) => (
        <Tarjeta key={d.etiqueta} radio={16} style={estilos.dato}>
          <Cuerpo color={colores.textoSecundario}>{d.etiqueta}</Cuerpo>
          <Titulo tamano={28} style={estilos.valor}>{d.valor}</Titulo>
        </Tarjeta>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  superior: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gapChico: { gap: 10 },
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  leyenda: { flexDirection: 'row', gap: 16 },
  itemLeyenda: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  raya: { width: 16, height: 4, borderRadius: 2 },
  datos: { flexDirection: 'row', gap: 10 },
  pitlane: { height: 200, borderRadius: 14 },
  dato: { flex: 1, gap: 8 },
  valor: { textTransform: 'none', fontFamily: fuentes.tituloBold },
});
