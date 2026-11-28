import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, OctagonX, Power, RefreshCw } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';
import { z } from 'zod';

import { Boton } from '@/components/ui/Boton';
import { BotonIcono } from '@/components/ui/BotonIcono';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo, Etiqueta, Titulo } from '@/components/ui/Texto';
import { VistaEscena3D } from '@/components/escena3d/VistaEscena3D';
import type { Vista } from '@/components/escena3d/tipos';
import { Segmentado } from '@/components/ui/Segmentado';
import { BotonParo } from '@/features/garage/BotonParo';
import { habilitar, led, modoCarrera, paro, reanudar, standby } from '@/features/garage/contrato';
import { TEXTOS_MOTIVO } from '@/features/garage/credencial';
import { estadoParo, fasePanel, mensajesPorSegundo, PATRON_ALARMA_SETA, poseChasis, type FasePanel } from '@/features/garage/estadoGarage';
import { PanelLeds } from '@/features/garage/PanelLeds';
import { PanelTelemetria } from '@/features/garage/PanelTelemetria';
import { SelectorModo } from '@/features/garage/SelectorModo';
import { useAhora } from '@/features/garage/useAhora';
import { useGarage } from '@/features/garage/useGarage';
import { useModos } from '@/features/garage/useModos';
import { cuentaRegresiva } from '@/lib/fechas';
import { colores, radios } from '@/theme/tokens';

// El id llega por la URL: se valida antes de usarlo.
const Parametros = z.object({ cabina: z.string().regex(/^CAB-\d{2}$/) });

const VISTAS_3D: readonly { valor: Vista; texto: string }[] = [
  { valor: 'isometrica', texto: 'Iso' },
  { valor: 'lateral', texto: 'Lateral' },
  { valor: 'frontal', texto: 'Frontal' },
  { valor: 'cabina', texto: 'Cabina' },
];

const FASES: Record<FasePanel, { texto: string; color: string }> = {
  sin_enlace: { texto: 'Sin enlace', color: colores.textoTerciario },
  sin_datos: { texto: 'Sin telemetría', color: colores.amarillo },
  llave_apagada: { texto: 'Llave apagada', color: colores.textoTerciario },
  seta: { texto: 'Seta', color: colores.rojoTexto },
  paro: { texto: 'Paro', color: colores.rojoTexto },
  falla: { texto: 'Falla', color: colores.rojoTexto },
  activo: { texto: 'Activo', color: colores.verde },
  standby: { texto: 'Standby', color: colores.amarillo },
};

export default function MesaDeControl() {
  const p = Parametros.safeParse(useLocalSearchParams());
  if (!p.success) {
    return (
      <Pantalla>
        <Cuerpo>Cabina no válida. Vuelve a escanear el QR.</Cuerpo>
        <Boton texto="Volver al paddock" variante="contorno" onPress={() => router.dismissTo('/(tabs)')} />
      </Pantalla>
    );
  }
  return <Garage cabinaId={p.data.cabina} />;
}

function Garage({ cabinaId }: { cabinaId: string }) {
  const g = useGarage(cabinaId);
  const { modos } = useModos();
  const ahora = useAhora(500);
  const [paroEnviadoEn, setParoEnviadoEn] = useState<number | null>(null);
  const [modoElegido, setModoElegido] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [vista, setVista] = useState<Vista>('isometrica');

  const conectado = g.enlace === 'conectado';
  const edadMs = g.recibidaEn === null ? null : Math.max(0, ahora - g.recibidaEn);
  const fase = fasePanel(g.telemetria, edadMs ?? Number.POSITIVE_INFINITY, g.enlace);
  const paroEstado = estadoParo(paroEnviadoEn, g.telemetria?.paro === true && fase !== 'sin_datos', ahora);
  const disponibles = useMemo(() => modos.filter((m) => m.disponible).map((m) => m.id), [modos]);
  const restante = g.cabina ? cuentaRegresiva(new Date(g.cabina.expira).getTime() - ahora) : null;
  const sinEnlaceAviso = 'Sin enlace: el comando no salió.';
  const telemetriaFresca = fase === 'sin_datos' || fase === 'sin_enlace' ? null : g.telemetria;
  const pose = poseChasis(telemetriaFresca);

  const mandar = (ok: boolean) => setAviso(ok ? null : sinEnlaceAviso);

  // Alarma de seta: vibra en bucle mientras la telemetría diga que sigue presionada.
  const setaPresionada = fase === 'seta';
  useEffect(() => {
    if (!setaPresionada) return;
    Vibration.vibrate([...PATRON_ALARMA_SETA], true);
    return () => Vibration.cancel();
  }, [setaPresionada]);

  if (g.enlace === 'sin_acceso') {
    const m = TEXTOS_MOTIVO[g.motivo ?? 'error'];
    return (
      <Pantalla>
        <Encabezado cabinaId={cabinaId} />
        <Tarjeta style={estilos.gap}>
          <Titulo tamano={30} style={estilos.sinMayus}>{m.titulo}</Titulo>
          <Cuerpo color={colores.textoSecundario}>{m.texto}</Cuerpo>
        </Tarjeta>
        <Boton texto="Reintentar" iconoIzq={RefreshCw} variante="contorno" onPress={g.reintentar} />
        <Boton texto="Escanear el QR" onPress={() => router.replace('/escaner')} />
      </Pantalla>
    );
  }

  // Llave apagada: no se muestra ni se controla nada; solo se espera a que la enciendan.
  if (fase === 'llave_apagada') {
    return (
      <Pantalla>
        <Encabezado cabinaId={cabinaId} nombre={g.cabina?.nombre} fase={fase} restante={restante} fisica={g.cabina?.fisica} />
        <Tarjeta style={estilos.gap}>
          <View style={estilos.filaIcono}>
            <Power size={28} color={colores.textoSecundario} />
            <Titulo tamano={26} style={estilos.sinMayus}>Simulador apagado con la llave</Titulo>
          </View>
          <Cuerpo color={colores.textoSecundario}>
            Mientras la llave esté apagada no se puede ver ni controlar el simulador desde la app. Gira la llave para encenderlo; el garage se abre solo.
          </Cuerpo>
        </Tarjeta>
      </Pantalla>
    );
  }

  return (
    <Pantalla
      pie={
        <BotonParo
          estado={paroEstado}
          conEnlace={conectado}
          puedeReanudar={fase !== 'seta'}
          onParo={() => {
            const ok = g.enviar(paro, { tipo: 'paro' });
            if (ok) setParoEnviadoEn(Date.now());
            mandar(ok);
          }}
          onReanudar={() => {
            const ok = g.enviar(reanudar, { tipo: 'reanudar' });
            if (ok) setParoEnviadoEn(null);
            mandar(ok);
          }}
        />
      }>
      <Encabezado cabinaId={cabinaId} nombre={g.cabina?.nombre} fase={fase} restante={restante} fisica={g.cabina?.fisica} />

      {setaPresionada ? (
        <View style={estilos.alarma} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          <OctagonX size={32} color={colores.blanco} />
          <View style={estilos.flex}>
            <Titulo tamano={24} color={colores.blanco}>SETA DE EMERGENCIA PRESIONADA</Titulo>
            <Cuerpo color={colores.blanco}>Motores sin energía. Al soltarla, el paro sigue: se quita desde el panel del simulador.</Cuerpo>
          </View>
        </View>
      ) : null}
      {aviso ? <Cuerpo color={colores.rojoTexto}>{aviso}</Cuerpo> : null}
      {g.enlace !== 'conectado' ? (
        <Cuerpo color={colores.amarillo}>{g.enlace === 'reconectando' ? 'Reconectando con el broker…' : 'Conectando con el broker…'}</Cuerpo>
      ) : null}

      <Etiqueta>Estado del simulador</Etiqueta>
      <View style={estilos.escena}>
        <VistaEscena3D vista={vista} cabeceo={pose.cabeceo} alabeo={pose.alabeo} enMovimiento={fase === 'activo'} interactiva style={estilos.escenaCaja} />
        <View style={estilos.poseEtiqueta} pointerEvents="none">
          <Cifra color={colores.textoSecundario}>{telemetriaFresca ? `cabeceo ${pose.cabeceo}° · alabeo ${pose.alabeo}°` : 'sin telemetría · chasis nivelado'}</Cifra>
        </View>
      </View>
      <Segmentado opciones={VISTAS_3D} valor={vista} onCambio={setVista} />

      <Etiqueta>Control</Etiqueta>
      <Tarjeta style={estilos.gap}>
        <Cuerpo color={colores.textoSecundario}>Simulador</Cuerpo>
        <View style={estilos.fila}>
          <Boton
            texto="Habilitar"
            style={estilos.flex}
            variante={fase === 'activo' ? 'contorno' : 'primario'}
            deshabilitado={!conectado || fase === 'paro' || fase === 'seta' || fase === 'activo' || fase === 'falla'}
            onPress={() => mandar(g.enviar(habilitar, { tipo: 'habilitar' }))}
          />
          <Boton
            texto="Standby"
            style={estilos.flex}
            variante="contorno"
            deshabilitado={!conectado || fase !== 'activo'}
            onPress={() => mandar(g.enviar(standby, { tipo: 'standby' }))}
          />
        </View>
        <Cuerpo color={colores.textoTerciario} style={estilos.nota}>El estado cambia cuando la telemetría lo confirma, no al tocar.</Cuerpo>
      </Tarjeta>

      <SelectorModo
        modos={modos}
        seleccionado={modoElegido}
        aplicadoFirmware={g.telemetria?.modo ?? null}
        editable={conectado && fase === 'standby'}
        onElegir={(id) => {
          const ok = g.enviar((meta) => modoCarrera(id, disponibles, meta), { tipo: 'modo', detalle: { mode: id } });
          if (ok) setModoElegido(id);
          mandar(ok);
        }}
      />

      <PanelLeds
        habilitado={conectado}
        onAplicar={(config) =>
          mandar(g.enviar((meta) => led(config, meta), { tipo: 'led', detalle: { modo: config.modo, efecto: config.efecto, velocidad: config.velocidad } }))
        }
      />

      <PanelTelemetria
        t={telemetriaFresca}
        esp32={g.esp32}
        mensajesSeg={mensajesPorSegundo(g.marcas, ahora)}
        edadMs={edadMs}
        ultimoAck={g.ultimoAck ? `Último ack #${g.ultimoAck.seq}: ${g.ultimoAck.ok ? 'aplicado' : `rechazado (${g.ultimoAck.reason ?? 'sin motivo'})`}` : null}
      />
    </Pantalla>
  );
}

type PropsEncabezado = { cabinaId: string; nombre?: string; fase?: FasePanel; restante?: string | null; fisica?: boolean };

function Encabezado({ cabinaId, nombre, fase, restante, fisica }: PropsEncabezado) {
  const f = fase ? FASES[fase] : null;
  return (
    <View style={estilos.encabezado}>
      <BotonIcono icono={ArrowLeft} etiqueta="Salir del garage" onPress={() => router.dismissTo('/(tabs)')} />
      <View style={estilos.flex}>
        <Etiqueta>{`Garage · ${cabinaId}${fisica === false ? ' · simulada' : ''}`}</Etiqueta>
        <Titulo tamano={30}>{nombre ?? 'Mesa de control'}</Titulo>
        {restante ? <Cifra color={colores.textoSecundario}>{`Tu sesión termina en ${restante}`}</Cifra> : null}
      </View>
      {f ? (
        <View style={[estilos.pildora, { borderColor: f.color }]} accessibilityLiveRegion="polite">
          <Cifra color={f.color}>{f.texto.toUpperCase()}</Cifra>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  fila: { flexDirection: 'row', gap: 10 },
  gap: { gap: 12 },
  nota: { fontSize: 13 },
  sinMayus: { textTransform: 'none', flexShrink: 1 },
  filaIcono: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  alarma: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colores.rojo, borderRadius: radios.xl, padding: 16 },
  escena: { height: 260, borderRadius: radios.xl, overflow: 'hidden', borderWidth: 1, borderColor: colores.linea },
  escenaCaja: { borderRadius: 0 },
  poseEtiqueta: { position: 'absolute', left: 12, bottom: 10, backgroundColor: 'rgba(12,13,16,0.75)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  pildora: { borderWidth: 1, borderRadius: radios.sm, paddingHorizontal: 10, paddingVertical: 6 },
});
