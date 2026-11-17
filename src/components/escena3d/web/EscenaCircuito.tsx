// Lado WEB. Vista isométrica ortográfica: el auto da vueltas a un circuito siguiendo una curva.
import { Line, OrthographicCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CatmullRomCurve3, Vector3, type Group } from 'three';

import trazados from '../../../data/trazados.json';
import type { Calidad } from '../tipos';
import { Estudio } from './Estudio';
import { Monoplaza } from './Monoplaza';

const PISTA = 'hermanos-rodriguez';
const ESCALA = 0.32; // unidades del trazado (0-100) → mundo
const SEGUNDOS_POR_VUELTA = 22;
const LARGO_AUTO = 3.2;
const MUESTRAS = 400;

type Props = { calidad: Calidad; onListo?: () => void; onError?: (m: string) => void };

function crearCurva(): CatmullRomCurve3 {
  const puntos = trazados[PISTA].puntos;
  const cx = puntos.reduce((s, p) => s + p[0], 0) / puntos.length;
  const cy = puntos.reduce((s, p) => s + p[1], 0) / puntos.length;
  return new CatmullRomCurve3(
    puntos.map(([x, y]) => new Vector3((x - cx) * ESCALA, 0.02, (y - cy) * ESCALA)),
    true,
    'centripetal',
  );
}

export function EscenaCircuito({ calidad, onListo, onError }: Props) {
  const curva = useMemo(() => crearCurva(), []);
  const linea = useMemo(() => curva.getSpacedPoints(MUESTRAS), [curva]);
  const auto = useRef<Group>(null);
  const progreso = useRef(0);
  const { size } = useThree();
  const zoom = Math.min(size.width, size.height) / 24;

  useFrame((_, delta) => {
    const g = auto.current;
    if (!g) return;
    progreso.current = (progreso.current + delta / SEGUNDOS_POR_VUELTA) % 1;
    const p = curva.getPointAt(progreso.current);
    const t = curva.getTangentAt(progreso.current);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.atan2(t.x, t.z); // la nariz (+Z) apunta en la dirección de avance
  });

  return (
    <>
      <color attach="background" args={['#111318']} />
      <OrthographicCamera makeDefault position={[30, 30, 30]} zoom={zoom} near={0.1} far={200} onUpdate={(c) => c.lookAt(0, 0, 0)} />
      <Estudio calidad={calidad === 'alta' ? 'media' : calidad} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#111318" roughness={0.95} />
      </mesh>
      <gridHelper args={[60, 30, '#1F2228', '#181A1F']} position={[0, 0.005, 0]} />
      <Line points={linea} color="#3B404B" lineWidth={1.3} worldUnits />
      <Line points={linea} color="#A3A9B4" lineWidth={0.1} worldUnits dashed dashSize={0.5} gapSize={0.5} />
      <group ref={auto}>
        <Monoplaza largo={LARGO_AUTO} onListo={onListo} onError={onError} />
      </group>
    </>
  );
}
