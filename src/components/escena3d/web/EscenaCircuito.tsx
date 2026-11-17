// Lado WEB. Vista isométrica ortográfica: el auto da vueltas a un circuito siguiendo una curva.
import { Line, OrthographicCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CatmullRomCurve3, Vector3, type Group } from 'three';

import trazados from '../../../data/trazados.json';
import type { Calidad } from '../tipos';
import { crearCinta } from './cinta';
import { Estudio } from './Estudio';
import { Monoplaza } from './Monoplaza';

const PISTA = 'hermanos-rodriguez';
const ESCALA = 0.42; // unidades del trazado (0-100) → mundo
const SEGUNDOS_POR_VUELTA = 26;
const MUESTRAS = 500;
// Proporción cercana a la real: un F1 de ~5.6 m sobre una pista de ~13 m de ancho.
const LARGO_AUTO = 2.0;
const ANCHO_PISTA = 2.6;
const ANCHO_BORDE = 3.0;
// La cámara isométrica sigue al auto: se ve una parte amplia del trazado y el auto se lee bien.
const MUNDO_VISIBLE_ANCHO = 22;
const MUNDO_VISIBLE_ALTO = 13;
const DESFASE_CAMARA = new Vector3(30, 30, 30);
const SUAVIDAD_CAMARA = 3; // mayor = sigue más pegada

type Props = { calidad: Calidad; onListo?: () => void; onError?: (m: string) => void };

function crearCurva(): CatmullRomCurve3 {
  const puntos = trazados[PISTA].puntos;
  const cx = puntos.reduce((s, p) => s + p[0], 0) / puntos.length;
  const cy = puntos.reduce((s, p) => s + p[1], 0) / puntos.length;
  return new CatmullRomCurve3(
    puntos.map(([x, y]) => new Vector3((x - cx) * ESCALA, 0, (y - cy) * ESCALA)),
    true,
    'centripetal',
  );
}

export function EscenaCircuito({ calidad, onListo, onError }: Props) {
  const curva = useMemo(() => crearCurva(), []);
  // Cada capa va un poco más arriba que la anterior para no parpadear (z-fighting).
  const borde = useMemo(() => crearCinta(curva, ANCHO_BORDE, 0.01, MUESTRAS), [curva]);
  const asfalto = useMemo(() => crearCinta(curva, ANCHO_PISTA, 0.02, MUESTRAS), [curva]);
  const centro = useMemo(() => curva.getSpacedPoints(MUESTRAS).map((p) => new Vector3(p.x, 0.03, p.z)), [curva]);
  useEffect(() => () => { borde.dispose(); asfalto.dispose(); }, [borde, asfalto]);
  const auto = useRef<Group>(null);
  const progreso = useRef(0);
  const { size, camera } = useThree();
  const mira = useRef(new Vector3());
  const zoom = Math.min(size.width / MUNDO_VISIBLE_ANCHO, size.height / MUNDO_VISIBLE_ALTO);

  useFrame((_, delta) => {
    const g = auto.current;
    if (!g) return;
    progreso.current = (progreso.current + delta / SEGUNDOS_POR_VUELTA) % 1;
    const p = curva.getPointAt(progreso.current);
    const t = curva.getTangentAt(progreso.current);
    g.position.set(p.x, 0.03, p.z);
    g.rotation.y = Math.atan2(t.x, t.z); // la nariz (+Z) apunta en la dirección de avance
    // Seguimiento suave: el punto de mira se acerca al auto sin saltos.
    mira.current.lerp(p, Math.min(1, delta * SUAVIDAD_CAMARA));
    camera.position.copy(mira.current).add(DESFASE_CAMARA);
    camera.lookAt(mira.current);
  });

  return (
    <>
      <color attach="background" args={['#111318']} />
      <OrthographicCamera makeDefault position={[30, 30, 30]} zoom={zoom} near={0.1} far={200} />
      <Estudio calidad={calidad === 'alta' ? 'media' : calidad} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#14161A" roughness={0.95} />
      </mesh>
      <gridHelper args={[80, 40, '#1C1F25', '#181A1F']} position={[0, 0.002, 0]} />
      <mesh geometry={borde}>
        <meshStandardMaterial color="#A3A9B4" roughness={0.6} />
      </mesh>
      <mesh geometry={asfalto}>
        <meshStandardMaterial color="#2F333B" roughness={0.85} />
      </mesh>
      <Line points={centro} color="#7D8491" lineWidth={1} dashed dashSize={0.6} gapSize={0.6} />
      <group ref={auto}>
        <Monoplaza largo={LARGO_AUTO} onListo={onListo} onError={onError} />
      </group>
    </>
  );
}
