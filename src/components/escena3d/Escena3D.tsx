'use dom';

// DOM component: este archivo y lo que importa corren en un WebView (código web empaquetado,
// nada remoto). REGLA: aquí no se importa react-native, react-native-svg ni lucide.
import { Canvas } from '@react-three/fiber';
import type { DOMProps } from 'expo/dom';
import { useCallback, type CSSProperties } from 'react';
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three';

import { CALIDADES, VISTAS, type Calidad, type Vista } from './tipos';
import { EscenaGarage } from './web/EscenaGarage';
import { instalarGuardiaRed } from './web/guardiaRed';
import { LimiteDeError } from './web/LimiteDeError';
import { MedidorFps } from './web/MedidorFps';

// Se instala una vez, al cargar el bundle web del WebView.
instalarGuardiaRed();

type Props = {
  vista?: Vista;
  /** Inclinación del chasis en grados (de la telemetría). */
  cabeceo?: number;
  alabeo?: number;
  /** Con el simulador moviéndose la sombra se recalcula; quieto, queda fija (ahorra GPU). */
  enMovimiento?: boolean;
  calidad?: Calidad;
  // Acciones nativas: funciones de primer nivel, asíncronas y con argumentos serializables.
  onListo?: () => Promise<void>;
  onFps?: (fps: number) => Promise<void>;
  onError?: (mensaje: string) => Promise<void>;
  dom?: DOMProps;
};

const LARGO_MAX_ERROR = 200;
const LIMITE_GRADOS = 30;
const DPR: Record<Calidad, number | [number, number]> = { alta: [1, 2], media: [1, 1.5], baja: 1 };
const ESTILO: CSSProperties = { position: 'fixed', inset: 0, background: '#0C0D10', touchAction: 'none' };

const elegir = <T extends string>(valor: unknown, validos: readonly T[], porDefecto: T): T =>
  validos.includes(valor as T) ? (valor as T) : porDefecto;

/** Lo que cruza el puente se valida: un número raro deja el chasis nivelado. */
const grados = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(LIMITE_GRADOS, Math.max(-LIMITE_GRADOS, v)) : 0);

export default function Escena3D(props: Props) {
  const vista = elegir(props.vista, VISTAS, 'isometrica');
  const calidad = elegir(props.calidad, CALIDADES, 'alta');
  const { onListo, onFps, onError } = props;

  const listo = useCallback(() => void onListo?.(), [onListo]);
  const fps = useCallback((v: number) => void onFps?.(v), [onFps]);
  const error = useCallback((m: string) => {
    console.warn('[escena3d]', m);
    void onError?.(m.slice(0, LARGO_MAX_ERROR));
  }, [onError]);

  return (
    <div style={ESTILO}>
      {/* key = calidad: el antialias solo se elige al crear el contexto WebGL. */}
      <Canvas
        key={calidad}
        dpr={DPR[calidad]}
        gl={{ antialias: calidad !== 'baja', toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace, powerPreference: 'high-performance' }}
        camera={{ position: [5, 4, 7], fov: 40 }}>
        {/* Cualquier fallo de la escena se reporta al lado nativo; el WebView no queda colgado. */}
        <LimiteDeError respaldo={null} onError={error}>
          <EscenaGarage
            vista={vista}
            cabeceo={grados(props.cabeceo)}
            alabeo={grados(props.alabeo)}
            enMovimiento={props.enMovimiento === true}
            calidad={calidad}
            onListo={listo}
            onError={error}
          />
        </LimiteDeError>
        <MedidorFps onFps={fps} />
      </Canvas>
    </div>
  );
}
