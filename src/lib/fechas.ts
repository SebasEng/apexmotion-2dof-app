const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const;

const dosDigitos = (n: number) => String(n).padStart(2, '0');

export function hora(iso: string): string {
  const d = new Date(iso);
  return `${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;
}

export function rangoHoras(inicia: string, termina: string): string {
  return `${hora(inicia)} – ${hora(termina)}`;
}

export function diaCorto(d: Date): string {
  return DIAS_CORTOS[d.getDay()];
}

export function mesCorto(d: Date): string {
  return MESES[d.getMonth()];
}

export function mesLargo(d: Date): string {
  return MESES_LARGOS[d.getMonth()];
}

export function esHoy(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString();
}

/** Los próximos `n` días a partir de hoy (00:00 local). Devuelve copias nuevas. */
export function proximosDias(n: number): Date[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + i));
}

export function saludoSegunHora(fecha = new Date()): string {
  const h = fecha.getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

/** mm:ss a partir de milisegundos (nunca negativo). */
export function cuentaRegresiva(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${dosDigitos(Math.floor(total / 60))}:${dosDigitos(total % 60)}`;
}
