import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { CodigoPais } from '@/data/pistas';

type Props = { codigo: CodigoPais; ancho?: number };

// Banderas dibujadas a mano en SVG (proporción 3:2 para todas, simplificadas). Sin emoji.
const VB = '0 0 30 20';

function Tricolor({ a, b, c }: { a: string; b: string; c: string }) {
  return (
    <>
      <Rect x={0} y={0} width={10} height={20} fill={a} />
      <Rect x={10} y={0} width={10} height={20} fill={b} />
      <Rect x={20} y={0} width={10} height={20} fill={c} />
    </>
  );
}

function ReinoUnido() {
  return (
    <>
      <Rect width={30} height={20} fill="#012169" />
      <Path d="M0 0L30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth={4} />
      <Path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth={1.4} />
      <Path d="M15 0V20M0 10H30" stroke="#FFFFFF" strokeWidth={6} />
      <Path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth={3.4} />
    </>
  );
}

function Brasil() {
  return (
    <>
      <Rect width={30} height={20} fill="#009C3B" />
      <Path d="M15 2.5L27.5 10L15 17.5L2.5 10Z" fill="#FFDF00" />
      <Circle cx={15} cy={10} r={4.6} fill="#002776" />
    </>
  );
}

function Contenido({ codigo }: { codigo: CodigoPais }) {
  switch (codigo) {
    case 'MX':
      return (
        <>
          <Tricolor a="#006847" b="#FFFFFF" c="#CE1126" />
          <Circle cx={15} cy={10} r={2.6} fill="#8C6A3E" />
        </>
      );
    case 'IT':
      return <Tricolor a="#009246" b="#FFFFFF" c="#CE2B37" />;
    case 'GB':
      return <ReinoUnido />;
    case 'JP':
      return (
        <>
          <Rect width={30} height={20} fill="#FFFFFF" />
          <Circle cx={15} cy={10} r={6} fill="#BC002D" />
        </>
      );
    case 'BR':
      return <Brasil />;
    case 'MC':
      return (
        <>
          <Rect width={30} height={10} fill="#CE1126" />
          <Rect y={10} width={30} height={10} fill="#FFFFFF" />
        </>
      );
  }
}

export function Bandera({ codigo, ancho = 30 }: Props) {
  return (
    <Svg width={ancho} height={(ancho * 2) / 3} viewBox={VB} accessibilityLabel={`Bandera ${codigo}`}>
      <Contenido codigo={codigo} />
    </Svg>
  );
}
