import mqtt, { type MqttClient } from 'mqtt';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { pedirCredencial, registrarComando, type TipoComando } from '@/features/garage/api';
import {
  interpretarAck,
  interpretarEstadoEnlace,
  interpretarTelemetria,
  latido,
  topicosDe,
  type Ack,
  type Mensaje,
  type Telemetria,
  type Topicos,
} from '@/features/garage/contrato';
import type { Credencial, MotivoSinGarage } from '@/features/garage/credencial';
import { esperaReconexion, PERIODO_LATIDO_MS, type Enlace } from '@/features/garage/estadoGarage';

const MAX_MARCAS = 60;

export type Garage = {
  enlace: Enlace;
  motivo: MotivoSinGarage | null;
  cabina: Pick<Credencial, 'nombre' | 'fisica' | 'expira' | 'prefijo'> | null;
  esp32: 'online' | 'offline' | null;
  telemetria: Telemetria | null;
  recibidaEn: number | null;
  marcas: readonly number[];
  ultimoAck: Ack | null;
  /** Publica un comando. Devuelve false si no hay enlace (la pantalla lo avisa). */
  enviar: (crear: (meta: { seq: number; ts: number }) => Mensaje, bitacora?: { tipo: TipoComando; detalle?: Record<string, unknown> }) => boolean;
  reintentar: () => void;
};

/**
 * Conexión MQTT del garage de una cabina.
 * - La credencial se pide a la Edge Function con el check-in vigente y vive SOLO en memoria (nunca en disco).
 * - Solo opera en primer plano (RNF-08): al ir a segundo plano se desconecta y al volver reconecta.
 * - Reconexión con retroceso exponencial (RF-21) y latido periódico para el firmware.
 */
export function useGarage(cabinaId: string): Garage {
  const [enlace, setEnlace] = useState<Enlace>('conectando');
  const [motivo, setMotivo] = useState<MotivoSinGarage | null>(null);
  const [cabina, setCabina] = useState<Garage['cabina']>(null);
  const [esp32, setEsp32] = useState<Garage['esp32']>(null);
  const [telemetria, setTelemetria] = useState<Telemetria | null>(null);
  const [recibidaEn, setRecibidaEn] = useState<number | null>(null);
  const [ultimoAck, setUltimoAck] = useState<Ack | null>(null);
  const [marcas, setMarcas] = useState<readonly number[]>([]);
  const [primerPlano, setPrimerPlano] = useState(AppState.currentState === 'active');
  const [intentoManual, setIntentoManual] = useState(0);

  const cliente = useRef<MqttClient | null>(null);
  const topicos = useRef<Topicos | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (e) => setPrimerPlano(e === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!primerPlano) return; // En segundo plano no hay conexión (ver `enlaceVisible`).
    let cancelado = false;
    let intentos = 0;
    let temporizadorLatido: ReturnType<typeof setInterval> | null = null;
    let temporizadorFin: ReturnType<typeof setTimeout> | null = null;

    async function abrir() {
      setEnlace('conectando');
      setMotivo(null);
      const r = await pedirCredencial(cabinaId);
      if (cancelado) return;
      if (!r.ok) {
        setEnlace('sin_acceso');
        setMotivo(r.motivo);
        return;
      }
      const { credencial } = r;
      const t = topicosDe(credencial.prefijo);
      topicos.current = t;
      setCabina({ nombre: credencial.nombre, fisica: credencial.fisica, expira: credencial.expira, prefijo: credencial.prefijo });

      const c = mqtt.connect(credencial.url, {
        clientId: `apx-app-${Math.random().toString(16).slice(2, 10)}`,
        username: credencial.usuario ?? undefined,
        password: credencial.contrasena ?? undefined,
        protocolVersion: 4,
        clean: true,
        keepalive: 15,
        connectTimeout: 8000,
        reconnectPeriod: esperaReconexion(0),
      });
      cliente.current = c;

      c.on('connect', () => {
        intentos = 0;
        c.options.reconnectPeriod = esperaReconexion(0);
        setEnlace('conectado');
        c.subscribe({ [t.telemetria]: { qos: 0 }, [t.estado]: { qos: 1 }, [t.ack]: { qos: 1 } }, (err) => {
          if (err) console.warn('[mqtt] suscripción falló', err.message);
        });
      });
      c.on('reconnect', () => {
        intentos += 1;
        c.options.reconnectPeriod = esperaReconexion(intentos, Math.random());
        setEnlace('reconectando');
      });
      c.on('offline', () => setEnlace('reconectando'));
      c.on('error', (err) => console.warn('[mqtt] error', err.message));
      c.on('message', (topico, carga) => {
        const texto = carga.toString();
        if (topico === t.telemetria) {
          const dato = interpretarTelemetria(texto);
          if (!dato) return;
          const ahora = Date.now();
          setTelemetria(dato);
          setRecibidaEn(ahora);
          setMarcas((m) => (m.length >= MAX_MARCAS ? [...m.slice(1), ahora] : [...m, ahora]));
        } else if (topico === t.estado) {
          setEsp32(interpretarEstadoEnlace(texto));
        } else if (topico === t.ack) {
          const ack = interpretarAck(texto);
          if (ack) setUltimoAck(ack);
        }
      });

      temporizadorLatido = setInterval(() => {
        if (!c.connected) return;
        seq.current += 1;
        const m = latido({ seq: seq.current, ts: Date.now() });
        c.publish(t.latido, JSON.stringify(m.cuerpo), { qos: m.qos, retain: m.retener });
      }, PERIODO_LATIDO_MS);

      // Al terminar la reserva se cierra el garage.
      const restante = new Date(credencial.expira).getTime() - Date.now();
      temporizadorFin = setTimeout(() => {
        c.end(true);
        setEnlace('sin_acceso');
        setMotivo('sin_acceso');
      }, Math.max(restante, 0));
    }

    abrir().catch((e: unknown) => {
      console.warn('[garage] no se pudo abrir', e instanceof Error ? e.message : e);
      if (!cancelado) {
        setEnlace('sin_acceso');
        setMotivo('error');
      }
    });

    return () => {
      cancelado = true;
      if (temporizadorLatido) clearInterval(temporizadorLatido);
      if (temporizadorFin) clearTimeout(temporizadorFin);
      cliente.current?.end(true);
      cliente.current = null;
      topicos.current = null;
    };
  }, [cabinaId, primerPlano, intentoManual]);

  const enviar = useCallback<Garage['enviar']>(
    (crear, bitacora) => {
      const c = cliente.current;
      const t = topicos.current;
      if (!c?.connected || !t) return false;
      seq.current += 1;
      const m = crear({ seq: seq.current, ts: Date.now() });
      c.publish(t[m.sufijo], JSON.stringify(m.cuerpo), { qos: m.qos, retain: m.retener });
      if (bitacora) registrarComando(cabinaId, bitacora.tipo, { seq: seq.current, ...bitacora.detalle });
      return true;
    },
    [cabinaId],
  );

  const reintentar = useCallback(() => setIntentoManual((n) => n + 1), []);

  // RNF-08: en segundo plano el garage se muestra desconectado aunque el último estado diga otra cosa.
  const enlaceVisible: Enlace = primerPlano ? enlace : 'desconectado';

  return { enlace: enlaceVisible, motivo, cabina, esp32, telemetria, recibidaEn, marcas, ultimoAck, enviar, reintentar };
}
