import { useEffect, useState } from 'react';

/** Reloj que se refresca cada `periodoMs` para calcular edades y cuentas regresivas. */
export function useAhora(periodoMs = 500): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), periodoMs);
    return () => clearInterval(id);
  }, [periodoMs]);
  return ahora;
}
