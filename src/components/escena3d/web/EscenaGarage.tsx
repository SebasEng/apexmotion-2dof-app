// Lado WEB. Box del garage con el chasis del simulador: el monoplaza va sobre una plataforma que se
// inclina en cabeceo y alabeo según la telemetría (suavizado para que 10 Hz se vean fluidos).
import { CameraControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import { useEffect, useRef } from 'react';
import { MathUtils, type Group } from 'three';

import { ENCUADRES } from '../camaras';
import type { Calidad, Vista } from '../tipos';
import { BoxGarage } from './BoxGarage';
import { Estudio } from './Estudio';
import { Monoplaza } from './Monoplaza';

const LARGO_AUTO = 4.6;
const ALTURA_PIVOTE = 0.55; // la junta cardán queda bajo el asiento
// Rapidez con la que el chasis alcanza la pose recibida (1/s). 10 ≈ alcanza el 90% en ~0.23 s.
const SUAVIZADO = 10;
const POLAR_MAX = Math.PI / 2 - 0.06;
const DISTANCIA_MIN = 0.2;
const DISTANCIA_MAX = 14;

// Un dedo gira, dos dedos acercan/alejan. Sin desplazamiento: movería el objetivo fuera del box.
const { ACTION } = CameraControlsImpl;
const TOQUES = { one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE };
const RATON = { left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.NONE, wheel: ACTION.DOLLY };

type Props = {
  vista: Vista;
  cabeceo: number;
  alabeo: number;
  enMovimiento: boolean;
  calidad: Calidad;
  onListo?: () => void;
  onError?: (m: string) => void;
};

export function EscenaGarage({ vista, cabeceo, alabeo, enMovimiento, calidad, onListo, onError }: Props) {
  const controles = useRef<CameraControls>(null);
  const chasis = useRef<Group>(null);

  useEffect(() => {
    const { posicion, objetivo } = ENCUADRES[vista];
    void controles.current?.setLookAt(...posicion, ...objetivo, true);
  }, [vista]);

  useFrame((_, delta) => {
    const g = chasis.current;
    if (!g) return;
    const k = 1 - Math.exp(-SUAVIZADO * delta);
    // Cabeceo positivo = nariz arriba (eje X); alabeo positivo = inclinado a la derecha (eje Z).
    g.rotation.x = MathUtils.lerp(g.rotation.x, -MathUtils.degToRad(cabeceo), k);
    g.rotation.z = MathUtils.lerp(g.rotation.z, -MathUtils.degToRad(alabeo), k);
  });

  return (
    <>
      <color attach="background" args={['#1A1C21']} />
      <CameraControls
        ref={controles}
        maxPolarAngle={POLAR_MAX}
        minDistance={DISTANCIA_MIN}
        maxDistance={DISTANCIA_MAX}
        smoothTime={0.6}
        touches={TOQUES}
        mouseButtons={RATON}
      />
      <Estudio calidad={calidad} sombraDinamica={enMovimiento} />
      <BoxGarage />
      {/* Base fija y columna de la junta cardán */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[2.2, 0.08, 4.4]} />
        <meshStandardMaterial color="#2A2E36" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, ALTURA_PIVOTE / 2, 0]}>
        <cylinderGeometry args={[0.09, 0.12, ALTURA_PIVOTE, 24]} />
        <meshStandardMaterial color="#7D8491" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Chasis móvil: gira alrededor del pivote */}
      <group ref={chasis} position={[0, ALTURA_PIVOTE, 0]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[1.9, 0.06, 4.2]} />
          <meshStandardMaterial color="#3B404B" metalness={0.5} roughness={0.5} />
        </mesh>
        <group position={[0, 0.06, 0]} scale={0.8}>
          <Monoplaza largo={LARGO_AUTO} onListo={onListo} onError={onError} />
        </group>
      </group>
    </>
  );
}
