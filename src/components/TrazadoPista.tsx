import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg';

import { trazadoDe } from '@/data/pistas';
import { colores } from '@/theme/tokens';

type Modo = 'miniatura' | 'sectores' | 'apagado';

type Props = { pistaId: string; ancho: number; modo?: Modo; color?: string };

const COLORES_SECTOR = [colores.rojoTexto, colores.amarillo, colores.texto] as const;

/**
 * Dibuja el trazado de una pista desde src/data/trazados.json
 * (generado a partir de bacinger/f1-circuits, licencia MIT).
 */
export function TrazadoPista({ pistaId, ancho, modo = 'miniatura', color = colores.texto }: Props) {
  const t = trazadoDe(pistaId);
  if (!t) return null;
  const [, , w, h] = t.viewBox.split(' ').map(Number);
  const alto = (ancho * h) / w;

  return (
    <Svg width={ancho} height={alto} viewBox={t.viewBox} accessibilityLabel="Trazado del circuito">
      {modo === 'miniatura' ? (
        <Path d={t.path} stroke={color} strokeWidth={3.2} fill="none" strokeLinejoin="round" />
      ) : null}
      {modo === 'apagado' ? (
        <Path d={t.path} stroke={colores.linea} strokeWidth={5} fill="none" strokeLinejoin="round" />
      ) : null}
      {modo === 'sectores' ? <Sectores sectores={t.sectores} meta={t.meta} /> : null}
    </Svg>
  );
}

function Sectores({ sectores, meta }: { sectores: [string, string, string]; meta: [number, number] }) {
  const [mx, my] = meta;
  return (
    <>
      {sectores.map((d, i) => (
        <Path key={`fondo-${i}`} d={d} stroke={colores.linea} strokeWidth={6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {sectores.map((d, i) => (
        <Path key={`s-${i}`} d={d} stroke={COLORES_SECTOR[i]} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <Rect x={mx - 0.8} y={my - 3.2} width={1.6} height={6.4} fill={colores.blanco} />
      <SvgText x={mx} y={Math.max(my - 5, 3)} fill={colores.textoSecundario} fontSize={3.6} textAnchor="middle">
        META
      </SvgText>
    </>
  );
}

export { COLORES_SECTOR };
