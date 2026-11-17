import { useCallback, useEffect, useState } from 'react';

import { obtenerCabinas, obtenerOcupados, type Cabina } from '@/features/reservas/api';
import type { Ocupado } from '@/features/reservas/disponibilidad';

type Estado = {
  cargando: boolean;
  error: string | null;
  cabinas: Cabina[];
  ocupados: Ocupado[];
  recargar: () => void;
};

const MS_DIA = 24 * 60 * 60 * 1000;

/** Cabinas y horarios ocupados del día elegido (de 00:00 a 00:00 del día siguiente). */
export function useDisponibilidad(dia: Date): Estado {
  const [cabinas, setCabinas] = useState<Cabina[]>([]);
  const [ocupados, setOcupados] = useState<Ocupado[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  // `cargando` se deriva: es true mientras la última respuesta no corresponda a la consulta actual.
  const [respondida, setRespondida] = useState<string | null>(null);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  const inicioDia = dia.getTime();
  const clave = `${inicioDia}-${version}`;

  useEffect(() => {
    let vigente = true;
    Promise.all([obtenerCabinas(), obtenerOcupados(new Date(inicioDia), new Date(inicioDia + MS_DIA))])
      .then(([c, o]) => {
        if (!vigente) return;
        if (!c.ok || !o.ok) {
          setError(!c.ok ? c.mensaje : !o.ok ? o.mensaje : null);
          return;
        }
        setError(null);
        setCabinas(c.datos);
        setOcupados(o.datos);
      })
      .catch((e: unknown) => {
        console.warn('[reservas] error inesperado al cargar disponibilidad', e instanceof Error ? e.name : e);
        if (vigente) setError('No se pudo cargar la disponibilidad.');
      })
      .finally(() => vigente && setRespondida(`${inicioDia}-${version}`));
    return () => {
      vigente = false;
    };
  }, [inicioDia, version]);

  return { cargando: respondida !== clave, error, cabinas, ocupados, recargar };
}
