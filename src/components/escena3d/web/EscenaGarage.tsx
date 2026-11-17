// Lado WEB. Box profesional: piso, paredes, tiras de luz emisivas y cámara con 6 perspectivas.
import { CameraControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import { useEffect, useRef, useState } from 'react';
import type { Group } from 'three';

import { ENCUADRE_ENTRADA, ENCUADRES } from '../camaras';
import type { Calidad, Vista } from '../tipos';
import { BoxGarage } from './BoxGarage';
import { Estudio } from './Estudio';
import { Monoplaza } from './Monoplaza';

const LARGO_AUTO = 4.6;
const Z_ENTRADA = 9; // el auto entra al box desde afuera
const VELOCIDAD_ENTRADA = 4.5; // unidades por segundo
// Límites para que la cámara no atraviese el piso ni se aleje del box.
const POLAR_MAX = Math.PI / 2 - 0.06;
const DISTANCIA_MIN = 0.2;
const DISTANCIA_MAX = 14;

// Un dedo gira, dos dedos acercan/alejan. Se desactiva el desplazamiento (truck): movería el
// objetivo de la cámara debajo del piso o fuera del box.
const { ACTION } = CameraControlsImpl;
const TOQUES = { one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE };
const RATON = { left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.NONE, wheel: ACTION.DOLLY };

// La entrada (auto y cámara) se ve una vez por visita. Este módulo vive lo que vive el WebView:
// si el Canvas se recrea al bajar la calidad, la entrada no se repite.
let entradaVista = false;

type Props = { vista: Vista; calidad: Calidad; onListo?: () => void; onError?: (m: string) => void };

export function EscenaGarage({ vista, calidad, onListo, onError }: Props) {
  const controles = useRef<CameraControls>(null);
  const auto = useRef<Group>(null);
  // La sombra de contacto se recalcula solo mientras el auto se mueve; luego queda fija (ahorra GPU).
  const [enMovimiento, setEnMovimiento] = useState(!entradaVista);

  useEffect(() => {
    const c = controles.current;
    if (!c) return;
    if (!entradaVista) {
      // Entrada: la cámara arranca arriba y baja hasta la vista pedida.
      const e = ENCUADRE_ENTRADA;
      void c.setLookAt(...e.posicion, ...e.objetivo, false);
      entradaVista = true;
    }
    const { posicion, objetivo } = ENCUADRES[vista];
    void c.setLookAt(...posicion, ...objetivo, true);
  }, [vista]);

  useFrame((_, delta) => {
    const g = auto.current;
    if (!g || g.position.z <= 0) return;
    g.position.z = Math.max(0, g.position.z - delta * VELOCIDAD_ENTRADA);
    if (g.position.z === 0) setEnMovimiento(false);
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
      <group ref={auto} position={[0, 0, entradaVista && !enMovimiento ? 0 : Z_ENTRADA]}>
        <Monoplaza largo={LARGO_AUTO} onListo={onListo} onError={onError} />
      </group>
    </>
  );
}
