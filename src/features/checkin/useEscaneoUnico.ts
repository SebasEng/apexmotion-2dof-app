import { useCallback, useRef, useState } from 'react';

import { checkinCabina } from '@/features/checkin/api';
import { CANDADO_LIBRE, intentarTomar, liberar, type Candado } from '@/features/checkin/candadoEscaneo';
import { validarPayloadQr, type RespuestaCheckin } from '@/features/checkin/protocolo';

export type EstadoEscaneo =
  | { fase: 'buscando' }
  | { fase: 'verificando' }
  | { fase: 'resultado'; respuesta: RespuestaCheckin }
  | { fase: 'error'; mensaje: string };

/**
 * Un escaneo = una llamada (reglas en candadoEscaneo.ts, con pruebas).
 * El candado vive en un ref porque se consulta de forma SÍNCRONA en cada evento de la cámara,
 * antes de que React vuelva a renderizar. Lo malformado se resuelve como `invalido` sin red.
 */
export function useEscaneoUnico() {
  const [estado, setEstado] = useState<EstadoEscaneo>({ fase: 'buscando' });
  const candado = useRef<Candado>(CANDADO_LIBRE);

  const alDetectar = useCallback(async (datos: string) => {
    const { tomar, siguiente } = intentarTomar(candado.current, datos, Date.now());
    candado.current = siguiente;
    if (!tomar) return;

    const qr = validarPayloadQr(datos);
    if (!qr.ok) {
      setEstado({ fase: 'resultado', respuesta: { estado: 'invalido' } });
      return;
    }
    setEstado({ fase: 'verificando' });
    try {
      const r = await checkinCabina(qr.payload);
      setEstado(r.ok ? { fase: 'resultado', respuesta: r.respuesta } : { fase: 'error', mensaje: r.mensaje });
    } catch (e: unknown) {
      console.warn('[checkin] error inesperado', e instanceof Error ? e.name : e);
      setEstado({ fase: 'error', mensaje: 'No se pudo verificar el QR. Inténtalo de nuevo.' });
    }
  }, []);

  const reiniciar = useCallback(() => {
    candado.current = liberar(candado.current, Date.now());
    setEstado({ fase: 'buscando' });
  }, []);

  return { estado, alDetectar, reiniciar };
}
