// Lado WEB. El auto sale del garage, entra al pit lane y se va; luego se repite.
import { Line, PerspectiveCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CatmullRomCurve3, Vector3, type Group } from 'three';

import type { Calidad } from '../tipos';
import { Estudio } from './Estudio';
import { Monoplaza } from './Monoplaza';

const SEGUNDOS_SALIDA = 5;
const SEGUNDOS_PAUSA = 1.2;
const BOXES = [-4.4, 0, 4.4];

type Props = { calidad: Calidad; onListo?: () => void; onError?: (m: string) => void };

export function EscenaPitLane({ calidad, onListo, onError }: Props) {
  const ruta = useMemo(
    () => new CatmullRomCurve3([new Vector3(0, 0, -4.2), new Vector3(0, 0, -1.8), new Vector3(1.2, 0, 0.6), new Vector3(5, 0, 1.6), new Vector3(16, 0, 1.6)]),
    [],
  );
  const auto = useRef<Group>(null);
  const tiempo = useRef(0);

  useFrame((_, delta) => {
    const g = auto.current;
    if (!g) return;
    tiempo.current = (tiempo.current + delta) % (SEGUNDOS_SALIDA + SEGUNDOS_PAUSA);
    const u = Math.min(1, tiempo.current / SEGUNDOS_SALIDA);
    const suave = u * u * (3 - 2 * u); // acelera al salir y frena al final
    const p = ruta.getPointAt(suave);
    const t = ruta.getTangentAt(suave);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.atan2(t.x, t.z);
  });

  return (
    <>
      <color attach="background" args={['#111318']} />
      <PerspectiveCamera makeDefault position={[7, 6.5, 10]} fov={38} onUpdate={(c) => c.lookAt(1.5, 0, -0.5)} />
      <Estudio calidad={calidad === 'alta' ? 'media' : calidad} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.6]}>
        <planeGeometry args={[40, 4]} />
        <meshStandardMaterial color="#2A2E36" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -3]}>
        <planeGeometry args={[40, 8]} />
        <meshStandardMaterial color="#1A1C21" roughness={0.7} />
      </mesh>
      <Line points={[[-20, 0.01, 3.5], [20, 0.01, 3.5]]} color="#FFC629" lineWidth={1.5} dashed dashSize={0.5} gapSize={0.4} />
      {BOXES.map((x) => (
        <group key={x} position={[x, 0, -4.2]}>
          <mesh position={[0, 1.6, -2.1]}>
            <boxGeometry args={[4.2, 3.2, 0.1]} />
            <meshStandardMaterial color="#16181D" />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <boxGeometry args={[3.8, 0.06, 0.12]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={x === 0 ? 3 : 0.8} />
          </mesh>
          <mesh position={[2.15, 1.6, 0]}>
            <boxGeometry args={[0.1, 3.2, 4.2]} />
            <meshStandardMaterial color="#111318" />
          </mesh>
        </group>
      ))}
      <group ref={auto}>
        <Monoplaza largo={3.4} onListo={onListo} onError={onError} />
      </group>
    </>
  );
}
