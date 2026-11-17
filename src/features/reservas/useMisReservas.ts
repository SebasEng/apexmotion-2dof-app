import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { obtenerMisReservas, type Reserva } from '@/features/reservas/api';

type Estado = { cargando: boolean; error: string | null; reservas: Reserva[]; ahora: Date; recargar: () => Promise<void> };

/**
 * Mis reservas; se recargan cada vez que la pantalla recibe el foco.
 * `ahora` se toma en cada recarga (no al montar): las pestañas siguen montadas y una reserva
 * que ya terminó no debe seguir viéndose como activa.
 */
export function useMisReservas(): Estado {
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ahora, setAhora] = useState(() => new Date());
  const montado = useRef(true);

  const recargar = useCallback(async () => {
    setCargando(true);
    setAhora(new Date());
    try {
      const r = await obtenerMisReservas();
      if (!montado.current) return;
      if (r.ok) {
        setReservas(r.datos);
        setError(null);
      } else {
        setError(r.mensaje);
      }
    } catch (e: unknown) {
      console.warn('[reservas] error inesperado', e instanceof Error ? e.name : e);
      if (montado.current) setError('No se pudieron cargar tus reservas.');
    } finally {
      if (montado.current) setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      montado.current = true;
      recargar();
      return () => {
        montado.current = false;
      };
    }, [recargar]),
  );

  return { cargando, error, reservas, ahora, recargar };
}
