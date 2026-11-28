import { StyleSheet, View } from 'react-native';

import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta } from '@/components/ui/Texto';
import type { Telemetria } from '@/features/garage/contrato';
import { esfuerzo, inclinacion, nivelTemperatura, type NivelTemperatura } from '@/features/garage/estadoGarage';
import { colores, radios } from '@/theme/tokens';

const COLOR_NIVEL: Record<NivelTemperatura, string> = {
  sin_dato: colores.textoTerciario,
  normal: colores.verde,
  alerta: colores.amarillo,
  critico: colores.rojoTexto,
};

const RPM_MIN = 800;
const RPM_MAX = 8500;

const fmt = (n: number | null, dec = 1, unidad = '') => (n === null ? '—' : `${n.toFixed(dec)}${unidad}`);

type Props = { t: Telemetria | null; esp32: 'online' | 'offline' | null; mensajesSeg: number; edadMs: number | null; ultimoAck: string | null };

export function PanelTelemetria({ t, esp32, mensajesSeg, edadMs, ultimoAck }: Props) {
  const seta = t ? t.seta : null;
  const llave = t ? t.llave : null;
  return (
    <View style={estilos.columna}>
      <Etiqueta>Telemetría en vivo</Etiqueta>
      <View style={estilos.fila}>
        <Eje titulo="Cabeceo · M1" real={t?.angulo.m1 ?? null} consigna={t?.consigna.m1 ?? null} avance={t?.pwm.m1Avance ?? 0} retroceso={t?.pwm.m1Retroceso ?? 0} />
        <Eje titulo="Alabeo · M2" real={t?.angulo.m2 ?? null} consigna={t?.consigna.m2 ?? null} avance={t?.pwm.m2Avance ?? 0} retroceso={t?.pwm.m2Retroceso ?? 0} />
      </View>
      <View style={estilos.fila}>
        <Temperatura titulo="Motor 1" c={t?.temperatura.m1 ?? null} />
        <Temperatura titulo="Motor 2" c={t?.temperatura.m2 ?? null} />
      </View>
      <Tarjeta radio={radios.lg} style={estilos.gap}>
        <View style={estilos.entre}>
          <Cuerpo color={colores.textoSecundario}>RPM del motor virtual</Cuerpo>
          <Cifra style={estilos.grande}>{t?.rpm === null || t?.rpm === undefined ? '—' : Math.round(t.rpm).toString()}</Cifra>
        </View>
        <Barra fraccion={t?.rpm ? (t.rpm - RPM_MIN) / (RPM_MAX - RPM_MIN) : 0} color={t?.rpm && t.rpm > 7500 ? colores.rojoTexto : colores.amarillo} />
      </Tarjeta>
      <Tarjeta radio={radios.lg} style={estilos.gap}>
        <Cuerpo color={colores.textoSecundario}>Seguridad y estado</Cuerpo>
        <View style={estilos.chips}>
          <Chip texto="ESP32" ok={esp32 === 'online'} valor={esp32 ?? 'sin dato'} />
          <Chip texto="Paro" ok={t ? !t.paro : null} valor={t ? (t.paro ? 'activo' : 'libre') : '—'} />
          <Chip texto="Seta" ok={seta === null ? null : !seta} valor={seta === null ? 'sin dato' : seta ? 'presionada' : 'libre'} />
          <Chip texto="Llave" ok={llave} valor={llave === null ? 'sin dato' : llave ? 'encendida' : 'apagada'} />
          <Chip texto="Habilitado" ok={t ? t.habilitadoSoftware : null} valor={t ? (t.habilitadoSoftware ? 'sí' : 'standby') : '—'} />
          <Chip texto="Motores" ok={t ? t.tensionMotores : null} valor={t ? (t.tensionMotores ? 'con tensión' : 'sin tensión') : '—'} />
          <Chip texto="Ventilador" ok={t ? t.ventilador : null} valor={t ? (t.ventilador ? 'on' : 'off') : '—'} />
          <Chip texto="Encoder 1" ok={t ? t.angulo.m1 !== null : null} valor={t ? (t.angulo.m1 !== null ? 'ok' : 'falla') : '—'} />
          <Chip texto="Encoder 2" ok={t ? t.angulo.m2 !== null : null} valor={t ? (t.angulo.m2 !== null ? 'ok' : 'falla') : '—'} />
        </View>
      </Tarjeta>
      <Tarjeta radio={radios.lg} style={estilos.gap}>
        <Cuerpo color={colores.textoSecundario}>Enlace</Cuerpo>
        <View style={estilos.entre}>
          <Cifra>{`${mensajesSeg.toFixed(1)} msg/s`}</Cifra>
          <Cifra color={edadMs !== null && edadMs > 1000 ? colores.amarillo : colores.texto}>{edadMs === null ? 'sin datos' : `último hace ${edadMs} ms`}</Cifra>
        </View>
        {ultimoAck ? <Cuerpo color={colores.textoTerciario} style={estilos.nota}>{ultimoAck}</Cuerpo> : null}
      </Tarjeta>
    </View>
  );
}

function Eje({ titulo, real, consigna, avance, retroceso }: { titulo: string; real: number | null; consigna: number | null; avance: number; retroceso: number }) {
  const pct = esfuerzo(avance, retroceso);
  const inc = inclinacion(real);
  return (
    <Tarjeta radio={radios.lg} style={[estilos.mitad, estilos.gap]}>
      <Cuerpo color={colores.textoSecundario}>{titulo}</Cuerpo>
      <Cifra style={estilos.grande}>{fmt(real, 1, '°')}</Cifra>
      <Cuerpo color={colores.textoTerciario} style={estilos.nota}>{`consigna ${fmt(consigna, 1, '°')} · inclinación ${inc === null ? '—' : `${inc > 0 ? '+' : ''}${inc}°`}`}</Cuerpo>
      <BarraCentrada pct={pct} />
      <Cuerpo color={colores.textoTerciario} style={estilos.nota}>{`PWM ${pct > 0 ? '+' : ''}${pct}%`}</Cuerpo>
    </Tarjeta>
  );
}

function Temperatura({ titulo, c }: { titulo: string; c: number | null }) {
  const nivel = nivelTemperatura(c);
  const texto = { sin_dato: 'sin sensor', normal: 'normal', alerta: 'alerta ≥ 45 °C', critico: 'crítico ≥ 70 °C' }[nivel];
  return (
    <Tarjeta radio={radios.lg} style={[estilos.mitad, estilos.gap, nivel === 'critico' && estilos.bordeRojo]}>
      <Cuerpo color={colores.textoSecundario}>{titulo}</Cuerpo>
      <Cifra style={estilos.grande} color={COLOR_NIVEL[nivel]}>{fmt(c, 1, ' °C')}</Cifra>
      <Cuerpo color={COLOR_NIVEL[nivel]} style={estilos.nota}>{texto}</Cuerpo>
    </Tarjeta>
  );
}

function Barra({ fraccion, color }: { fraccion: number; color: string }) {
  const f = Math.min(1, Math.max(0, fraccion));
  return (
    <View style={estilos.pista}>
      <View style={[estilos.relleno, { width: `${f * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Barra con el cero al centro: derecha = avance, izquierda = retroceso. */
function BarraCentrada({ pct }: { pct: number }) {
  const ancho = Math.min(50, Math.abs(pct) / 2);
  return (
    <View style={estilos.pista}>
      <View style={estilos.centro} />
      <View style={[estilos.relleno, { position: 'absolute', width: `${ancho}%`, backgroundColor: colores.amarillo }, pct >= 0 ? { left: '50%' } : { right: '50%' }]} />
    </View>
  );
}

function Chip({ texto, ok, valor }: { texto: string; ok: boolean | null; valor: string }) {
  const color = ok === null ? colores.textoTerciario : ok ? colores.verde : colores.rojoTexto;
  return (
    <View style={[estilos.chip, { borderColor: color }]}>
      <View style={[estilos.punto, { backgroundColor: color }]} />
      <Cuerpo style={estilos.chipTexto}>{`${texto}: ${valor}`}</Cuerpo>
    </View>
  );
}

const estilos = StyleSheet.create({
  columna: { gap: 12 },
  fila: { flexDirection: 'row', gap: 12 },
  mitad: { flex: 1 },
  gap: { gap: 8 },
  entre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grande: { fontSize: 24 },
  nota: { fontSize: 13, lineHeight: 17 },
  pista: { height: 8, borderRadius: 4, backgroundColor: colores.superficieAlta, overflow: 'hidden', justifyContent: 'center' },
  relleno: { height: 8, borderRadius: 4 },
  centro: { position: 'absolute', left: '50%', width: 2, height: 8, backgroundColor: colores.lineaFuerte },
  bordeRojo: { borderColor: colores.rojo },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  punto: { width: 8, height: 8, borderRadius: 4 },
  chipTexto: { fontSize: 13 },
});
