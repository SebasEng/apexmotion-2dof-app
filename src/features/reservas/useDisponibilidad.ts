import { useCallback, useEffect, useState } from 'react';

import { obtenerCabinas, obtenerOcupados, type Cabina } from '@/features/reservas/api';
import type { Ocupado } from '@/features/reservas/disponibilidad';

type Estado = {
  cargando: boolean;
  error: string | null;
  cabinas: Cabina[];
  ocupados: Ocupado[];
  /** Momento en que se consultó la disponibilidad: referencia para "ya pasó" y "Ahora". */
  consultadoEn: Date;
  recargar: () => void;
};

const MS_DIA = 24 * 60 * 60 * 1000;
// Una reserva de 60 min que empieza 23:45 termina 00:45: se consulta también esa franja del día siguiente.
const MS_EXTRA_MEDIANOCHE = 60 * 60 * 1000;
// Mientras la pantalla está abierta, la disponibilidad (y "ahora") se refresca en silencio.
const MS_REFRESCO = 60 * 1000;

type Respuesta = { ok: true; cabinas: Cabina[]; ocupados: Ocupado[] } | { ok: false; mensaje: string };

async function consultar(inicioDia: number): Promise<Respuesta> {
  try {
    const [c, o] = await Promise.all([obtenerCabinas(), obtenerOcupados(new Date(inicioDia), new Date(inicioDia + MS_DIA + MS_EXTRA_MEDIANOCHE))]);
    if (!c.ok) return { ok: false, mensaje: c.mensaje };
    if (!o.ok) return { ok: false, mensaje: o.mensaje };
    return { ok: true, cabinas: c.datos, ocupados: o.datos };
  } catch (e: unknown) {
    console.warn('[reservas] error inesperado al cargar disponibilidad', e instanceof Error ? e.name : e);
    return { ok: false, mensaje: 'No se pudo cargar la disponibilidad.' };
  }
}

/** Cabinas y horarios ocupados del día elegido (de 00:00 a 01:00 del día siguiente). */
export function useDisponibilidad(dia: Date): Estado {
  const [cabinas, setCabinas] = useState<Cabina[]>([]);
  const [ocupados, setOcupados] = useState<Ocupado[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [consultadoEn, setConsultadoEn] = useState(() => new Date());
  const [version, setVersion] = useState(0);
  // `cargando` se deriva: es true mientras la última respuesta no corresponda a la consulta actual.
  const [respondida, setRespondida] = useState<string | null>(null);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  const inicioDia = dia.getTime();
  const clave = `${inicioDia}-${version}`;

  useEffect(() => {
    let vigente = true;
    const aplicar = (r: Respuesta) => {
      if (!vigente) return;
      if (!r.ok) {
        setError(r.mensaje);
        return;
      }
      setError(null);
      setCabinas(r.cabinas);
      setOcupados(r.ocupados);
      setConsultadoEn(new Date());
    };
    consultar(inicioDia).then((r) => {
      aplicar(r);
      if (vigente) setRespondida(`${inicioDia}-${version}`);
    });
    const refresco = setInterval(() => void consultar(inicioDia).then(aplicar), MS_REFRESCO);
    return () => {
      vigente = false;
      clearInterval(refresco);
    };
  }, [inicioDia, version]);

  return { cargando: respondida !== clave, error, cabinas, ocupados, consultadoEn, recargar };
}
