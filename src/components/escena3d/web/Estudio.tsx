// Lado WEB. Iluminación de estudio sin descargar HDRI: el entorno se arma con Lightformers.
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';

import type { Calidad } from '../tipos';

type Props = { calidad: Calidad; sombraDinamica?: boolean };

// La decoración del W17 es casi negra: el estudio necesita reflejos fuertes para leer la forma.
const INTENSIDAD_ENTORNO = 1.8;

export function Estudio({ calidad, sombraDinamica = false }: Props) {
  return (
    <>
      {/* frames=1: el mapa de entorno se calcula una vez, no en cada cuadro. */}
      <Environment resolution={calidad === 'alta' ? 256 : 128} frames={1} environmentIntensity={INTENSIDAD_ENTORNO}>
        <Lightformer intensity={4} rotation-x={Math.PI / 2} position={[0, 6, -6]} scale={[12, 3, 1]} />
        <Lightformer intensity={3} rotation-x={Math.PI / 2} position={[0, 6, 2]} scale={[12, 1.5, 1]} />
        <Lightformer intensity={2.5} rotation-y={Math.PI / 2} position={[-7, 1.5, 0]} scale={[16, 0.8, 1]} />
        <Lightformer intensity={2.5} rotation-y={-Math.PI / 2} position={[7, 1.5, 0]} scale={[16, 0.8, 1]} />
        <Lightformer form="ring" color="#D40000" intensity={8} scale={2.5} position={[6, 4, 8]} target={[0, 0, 0]} />
      </Environment>
      <hemisphereLight args={['#ffffff', '#1a1c21', 0.6]} />
      <directionalLight position={[4, 8, 5]} intensity={1.6} />
      <directionalLight position={[-5, 4, -6]} intensity={0.7} />
      {calidad !== 'baja' ? (
        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.7}
          scale={9}
          blur={2.2}
          far={2}
          resolution={calidad === 'alta' ? 512 : 256}
          frames={sombraDinamica ? Infinity : 1}
        />
      ) : null}
    </>
  );
}
