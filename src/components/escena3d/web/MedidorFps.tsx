// Lado WEB. Cuenta cuadros y reporta los FPS al lado nativo cada 2 s.
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

const MS_REPORTE = 2000;
// Un cuadro de más de 250 ms no es lentitud de la escena: es una pausa (pestaña oculta, app en
// segundo plano). Se descarta y se reinicia la medición para no bajar la calidad por error.
const SEGUNDOS_PAUSA = 0.25;

export function MedidorFps({ onFps }: { onFps?: (fps: number) => void }) {
  const cuadros = useRef(0);
  const desde = useRef<number | null>(null);

  useFrame((_, delta) => {
    const ahora = performance.now();
    if (desde.current === null || delta > SEGUNDOS_PAUSA) {
      desde.current = ahora;
      cuadros.current = 0;
      return;
    }
    cuadros.current += 1;
    const transcurrido = ahora - desde.current;
    if (transcurrido >= MS_REPORTE) {
      onFps?.(Math.round((cuadros.current * 1000) / transcurrido));
      cuadros.current = 0;
      desde.current = ahora;
    }
  });
  return null;
}
