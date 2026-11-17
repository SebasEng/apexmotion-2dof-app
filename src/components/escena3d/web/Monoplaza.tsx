// Lado WEB (corre dentro del DOM component). Nada de react-native ni de react-native-svg aquí.
import { useGLTF } from '@react-three/drei';
import { Asset } from 'expo-asset';
import { Suspense, useEffect, useMemo } from 'react';
import { Box3, Vector3, type Group } from 'three';

import { LimiteDeError } from './LimiteDeError';

// El modelo viaja dentro del paquete de la app (Metro lo trata como asset): no se descarga de internet.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const MODULO_MODELO: unknown = require('@/assets/models/car.glb');

/** Orientación del GLB: el modelo original ya trae la nariz hacia +Z (verificado con la vista lateral). */
const ROTACION_MODELO_Y = 0;

function urlDelModelo(m: unknown): string {
  if (typeof m === 'string') return m;
  if (typeof m === 'object' && m !== null && 'uri' in m && typeof m.uri === 'string') return m.uri;
  if (typeof m === 'number') return Asset.fromModule(m).uri;
  throw new Error('No se pudo resolver la URL de car.glb');
}

type Props = { largo: number; onListo?: () => void; onError?: (mensaje: string) => void };

/** Monoplaza: el W17 (GLB) y, mientras carga o si falla, uno provisional hecho con primitivas. */
export function Monoplaza({ largo, onListo, onError }: Props) {
  const provisional = <MonoplazaProvisional largo={largo} />;
  return (
    <LimiteDeError respaldo={provisional} onError={onError}>
      <Suspense fallback={provisional}>
        <ModeloW17 largo={largo} onListo={onListo} />
      </Suspense>
    </LimiteDeError>
  );
}

function ModeloW17({ largo, onListo }: { largo: number; onListo?: () => void }) {
  // useDraco = false: el modelo usa meshopt; así drei nunca pide el decodificador Draco a un CDN.
  // La URL se resuelve aquí (no al importar el módulo): si falla, la atrapa el LimiteDeError.
  const url = useMemo(() => urlDelModelo(MODULO_MODELO), []);
  const { scene } = useGLTF(url, false, true);
  const modelo = useMemo(() => normalizar(scene.clone(true), largo), [scene, largo]);
  useEffect(() => onListo?.(), [onListo]);
  return <primitive object={modelo} />;
}

/** Centra el auto en X/Z, lo apoya en y = 0 y lo escala a `largo` (sin tocar el original en caché). */
function normalizar(objeto: Group, largo: number): Group {
  objeto.rotation.y = ROTACION_MODELO_Y;
  objeto.updateMatrixWorld(true);
  const caja = new Box3().setFromObject(objeto);
  const tam = caja.getSize(new Vector3());
  const escala = largo / Math.max(tam.x, tam.z);
  const centro = caja.getCenter(new Vector3());
  objeto.scale.setScalar(escala);
  objeto.position.set(-centro.x * escala, -caja.min.y * escala, -centro.z * escala);
  objeto.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  return objeto;
}

const PLATA = '#C4C8CE';
const NEGRO = '#15171B';

/** Monoplaza hecho con primitivas (plata con detalles negros), mismas medidas que el W17. */
export function MonoplazaProvisional({ largo }: { largo: number }) {
  const k = largo / 5.4;
  return (
    <group scale={k}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.9, 0.5, 4.2]} />
        <meshStandardMaterial color={PLATA} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.25, 2.55]}>
        <boxGeometry args={[1.9, 0.08, 0.5]} />
        <meshStandardMaterial color={NEGRO} />
      </mesh>
      <mesh position={[0, 0.95, -2.45]}>
        <boxGeometry args={[1.0, 0.1, 0.45]} />
        <meshStandardMaterial color={NEGRO} />
      </mesh>
      {[-1, 1].flatMap((lado) =>
        [-1.65, 1.75].map((z) => (
          <mesh key={`${lado}${z}`} position={[lado * 0.8, 0.36, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.36, 0.36, 0.38, 20]} />
            <meshStandardMaterial color={NEGRO} roughness={0.8} />
          </mesh>
        )),
      )}
    </group>
  );
}
