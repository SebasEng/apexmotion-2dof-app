import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta } from '@/components/ui/Texto';
import { useEsAdmin } from '@/features/auth/useEsAdmin';
import { diaCorto, hora } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import { colores, radios } from '@/theme/tokens';

type Perfil = { id: string; nombre: string | null; rol: 'piloto' | 'admin' };
type Reserva = { id: string; user_id: string | null; cabina_id: string; inicia: string; termina: string; estado: string; origen: string };
type Checkin = { reserva_id: string };
type Comando = { id: number; user_id: string; cabina_id: string; tipo: string; creado: string };
type Datos = { perfiles: Perfil[]; reservas: Reserva[]; checkins: Checkin[]; comandos: Comando[] };

async function leerTodo(): Promise<{ ok: true; datos: Datos } | { ok: false; error: string }> {
  const [p, r, c, b] = await Promise.all([
    supabase.from('profiles').select('id, nombre, rol'),
    supabase.from('reservas').select('id, user_id, cabina_id, inicia, termina, estado, origen').order('inicia', { ascending: false }).limit(50),
    supabase.from('checkins').select('reserva_id'),
    supabase.from('bitacora_comandos').select('id, user_id, cabina_id, tipo, creado').order('creado', { ascending: false }).limit(30),
  ]);
  const fallo = [p, r, c, b].find((x) => x.error);
  if (fallo?.error) return { ok: false, error: `No se pudo leer (${fallo.error.code}).` };
  return { ok: true, datos: { perfiles: p.data as Perfil[], reservas: r.data as Reserva[], checkins: c.data as Checkin[], comandos: b.data as Comando[] } };
}

/**
 * Auditoría de privacidad (solo lectura). Lo que ve un admin lo decide RLS en Supabase, no esta pantalla:
 * con una cuenta de piloto estas mismas consultas solo regresan sus propias filas.
 */
export default function Admin() {
  const esAdmin = useEsAdmin();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!esAdmin) return;
    let vivo = true;
    leerTodo().then((r) => {
      if (!vivo) return;
      if (r.ok) {
        setError(null);
        setDatos(r.datos);
      } else {
        setError(r.error);
      }
    });
    return () => {
      vivo = false;
    };
  }, [esAdmin, version]);

  if (esAdmin === false) {
    return (
      <Pantalla>
        <Encabezado etiqueta="Administración" titulo="Solo admins" />
        <Cuerpo color={colores.textoSecundario}>Tu cuenta es de piloto. Solo ves tus propios datos.</Cuerpo>
      </Pantalla>
    );
  }

  const nombre = (id: string | null) => (id ? (datos?.perfiles.find((x) => x.id === id)?.nombre ?? 'Sin nombre') : 'Bloqueo');
  const conCheckin = new Set(datos?.checkins.map((c) => c.reserva_id));

  return (
    <Pantalla>
      <Encabezado etiqueta="Administración" titulo="Auditoría" />
      <Tarjeta style={estilos.gap}>
        <Cuerpo color={colores.textoSecundario}>
          Como admin puedes leer todo para revisar la privacidad, pero no editar, borrar ni abrir garages ajenos. Cada piloto solo ve sus filas (RLS en
          Supabase). Esta vista no muestra correos.
        </Cuerpo>
        <Boton texto="Actualizar" variante="contorno" onPress={() => setVersion((v) => v + 1)} />
      </Tarjeta>
      {error ? <Cuerpo color={colores.rojoTexto}>{error}</Cuerpo> : null}
      {datos ? (
        <>
          <View style={estilos.fila}>
            <Cifra3 titulo="Cuentas" valor={datos.perfiles.length} />
            <Cifra3 titulo="Admins" valor={datos.perfiles.filter((x) => x.rol === 'admin').length} />
            <Cifra3 titulo="Check-ins" valor={datos.checkins.length} />
          </View>
          <Etiqueta>Últimas reservas</Etiqueta>
          {datos.reservas.length === 0 ? <Cuerpo color={colores.textoSecundario}>Sin reservas.</Cuerpo> : null}
          {datos.reservas.map((r) => (
            <Tarjeta key={r.id} radio={radios.lg} style={estilos.renglon}>
              <View style={estilos.flex}>
                <Cuerpo>{`${nombre(r.user_id)} · ${r.cabina_id}`}</Cuerpo>
                <Cuerpo color={colores.textoTerciario} style={estilos.nota}>{`${diaCorto(new Date(r.inicia))} ${hora(r.inicia)}–${hora(r.termina)} · ${r.estado}${r.origen === 'demo' ? ' · demo' : ''}`}</Cuerpo>
              </View>
              <Cifra color={conCheckin.has(r.id) ? colores.verde : colores.textoTerciario}>{conCheckin.has(r.id) ? 'CHECK-IN' : '—'}</Cifra>
            </Tarjeta>
          ))}
          <Etiqueta>Bitácora de comandos</Etiqueta>
          {datos.comandos.length === 0 ? <Cuerpo color={colores.textoSecundario}>Sin comandos registrados.</Cuerpo> : null}
          {datos.comandos.map((c) => (
            <View key={c.id} style={estilos.renglonPlano}>
              <Cifra color={c.tipo === 'paro' ? colores.rojoTexto : colores.texto}>{c.tipo.toUpperCase()}</Cifra>
              <Cuerpo style={estilos.flex} numberOfLines={1}>{`${nombre(c.user_id)} · ${c.cabina_id}`}</Cuerpo>
              <Cuerpo color={colores.textoTerciario} style={estilos.nota}>{`${diaCorto(new Date(c.creado))} ${hora(c.creado)}`}</Cuerpo>
            </View>
          ))}
        </>
      ) : null}
    </Pantalla>
  );
}

function Cifra3({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <Tarjeta radio={radios.lg} style={estilos.flex}>
      <Cuerpo color={colores.textoSecundario}>{titulo}</Cuerpo>
      <Cifra style={estilos.grande}>{valor.toString()}</Cifra>
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  gap: { gap: 12 },
  fila: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  grande: { fontSize: 26 },
  nota: { fontSize: 13 },
  renglon: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  renglonPlano: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colores.linea },
});
