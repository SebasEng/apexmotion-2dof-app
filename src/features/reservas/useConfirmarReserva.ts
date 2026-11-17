import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { crearReserva } from '@/features/reservas/api';
import { rangoDeHorario } from '@/features/reservas/disponibilidad';
import { diaCorto } from '@/lib/fechas';

type Datos = { dia: Date; hora: string; minutos: number; cabinaId: string; pistaId: string };

/**
 * Confirma una reserva una sola vez: el candado es un ref (síncrono), así dos toques rápidos
 * no envían dos inserts. Si falla, se avisa en español y se pide recargar la disponibilidad.
 */
export function useConfirmarReserva(alFallar: () => void) {
  const [enviando, setEnviando] = useState(false);
  const enCurso = useRef(false);

  const confirmar = useCallback(
    async ({ dia, hora, minutos, cabinaId, pistaId }: Datos) => {
      if (enCurso.current) return;
      enCurso.current = true;
      setEnviando(true);
      try {
        const { inicia, termina } = rangoDeHorario(dia, hora, minutos);
        const r = await crearReserva({ cabinaId, pistaId, inicia, termina });
        if (r.ok) {
          Alert.alert('Reserva confirmada', `${cabinaId} · ${diaCorto(dia)} ${dia.getDate()} · ${hora}`, [{ text: 'OK', onPress: () => router.navigate('/reservas') }]);
          return;
        }
        Alert.alert('No se pudo reservar', r.mensaje);
        alFallar(); // Alguien pudo ganar el horario: se actualiza la disponibilidad.
      } catch (e: unknown) {
        console.warn('[reservas] error inesperado al reservar', e instanceof Error ? e.name : e);
        Alert.alert('No se pudo reservar', 'Inténtalo de nuevo.');
      } finally {
        enCurso.current = false;
        setEnviando(false);
      }
    },
    [alFallar],
  );

  return { enviando, confirmar };
}
