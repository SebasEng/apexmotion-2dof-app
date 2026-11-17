// Lado WEB. Plataforma giratoria de la pantalla de Acceso.
import { Line, PerspectiveCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';

import type { Calidad } from '../tipos';
import { Estudio } from './Estudio';
import { Monoplaza } from './Monoplaza';

const RADIO = 3.1;
const VELOCIDAD_GIRO = 0.35; // rad/s

type Props = { calidad: Calidad; autoRotar: boolean; onListo?: () => void; onError?: (m: string) => void };

export function EscenaPlataforma({ calidad, autoRotar, onListo, onError }: Props) {
  const giro = useRef<Group>(null);
  const anillo = useMemo(
    () => Array.from({ length: 97 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      return [Math.cos(a) * (RADIO - 0.35), 0.07, Math.sin(a) * (RADIO - 0.35)] as [number, number, number];
    }),
    [],
  );

  useFrame((_, delta) => {
    if (autoRotar && giro.current) giro.current.rotation.y += delta * VELOCIDAD_GIRO;
  });

  return (
    <>
      <color attach="background" args={['#0C0D10']} />
      <PerspectiveCamera makeDefault position={[0, 5.2, 7.8]} fov={34} onUpdate={(c) => c.lookAt(0, 0.2, 0)} />
      <Estudio calidad={calidad} sombraDinamica={autoRotar} />
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[RADIO, RADIO, 0.06, 64]} />
        <meshStandardMaterial color="#1A1C21" metalness={0.4} roughness={0.45} />
      </mesh>
      <Line points={anillo} color="#D40000" lineWidth={1.5} dashed dashSize={0.25} gapSize={0.2} />
      <group ref={giro} position={[0, 0.06, 0]}>
        <Monoplaza largo={4.2} onListo={onListo} onError={onError} />
      </group>
    </>
  );
}
