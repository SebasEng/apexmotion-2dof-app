// Lado WEB. Box de F1 hecho con primitivas (sin logotipos de equipos): piso blanco brillante,
// plataforma negra y roja bajo el auto, paredes blancas con franja roja, encabezado rojo con luz,
// gabinetes con monitores, pilas de llantas, techo con paneles y la franja del pit lane al frente.
import { useMemo } from 'react';
import { Shape } from 'three';

const ROJO = '#D40000';
const BLANCO = '#EEF0F2';
const NEGRO = '#121317';
const GRIS = '#2A2E36';

// Medidas del box (el auto mide 4.6 y está en el origen con la nariz hacia +Z, el pit lane).
const ANCHO = 14;
const FONDO = -6;
const FRENTE = 7.5;
const ALTO = 3.6;
const LARGO = FRENTE - FONDO;
const LAMPARAS: readonly [number, number][] = [-3.5, 3.5].flatMap((x) => [-3, 0.5, 4].map((z) => [x, z] as [number, number]));

/** Plataforma alargada con puntas en chaflán, como la marca del piso donde se estaciona el auto. */
function plataforma(medioAncho: number, medioLargo: number, chaflan: number): Shape {
  const s = new Shape();
  s.moveTo(-medioAncho + chaflan, -medioLargo);
  s.lineTo(medioAncho - chaflan, -medioLargo);
  s.lineTo(medioAncho, -medioLargo + chaflan);
  s.lineTo(medioAncho, medioLargo - chaflan);
  s.lineTo(medioAncho - chaflan, medioLargo);
  s.lineTo(-medioAncho + chaflan, medioLargo);
  s.lineTo(-medioAncho, medioLargo - chaflan);
  s.lineTo(-medioAncho, -medioLargo + chaflan);
  s.closePath();
  return s;
}

function Piso() {
  const capas = useMemo(
    () => [
      { forma: plataforma(1.9, 3.5, 0.9), color: NEGRO, y: 0.004 },
      { forma: plataforma(1.62, 3.22, 0.78), color: ROJO, y: 0.006 },
      { forma: plataforma(1.52, 3.12, 0.74), color: BLANCO, y: 0.008 },
    ],
    [],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (FONDO + FRENTE) / 2]}>
        <planeGeometry args={[ANCHO, LARGO]} />
        <meshStandardMaterial color={BLANCO} roughness={0.16} metalness={0.05} />
      </mesh>
      {capas.map((c) => (
        <mesh key={c.color} rotation={[-Math.PI / 2, 0, 0]} position={[0, c.y, 0]}>
          <shapeGeometry args={[c.forma]} />
          <meshStandardMaterial color={c.color} roughness={0.3} />
        </mesh>
      ))}
      {/* Franja roja del pit lane y asfalto al frente del box. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, FRENTE + 0.25]}>
        <planeGeometry args={[ANCHO, 0.5]} />
        <meshStandardMaterial color={ROJO} roughness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, FRENTE + 6]}>
        <planeGeometry args={[30, 11]} />
        <meshStandardMaterial color="#3A3E46" roughness={0.85} />
      </mesh>
    </group>
  );
}

function Paredes() {
  return (
    <group>
      <mesh position={[0, ALTO / 2, FONDO]}>
        <planeGeometry args={[ANCHO, ALTO]} />
        <meshStandardMaterial color={BLANCO} roughness={0.5} />
      </mesh>
      {[-1, 1].map((lado) => (
        <group key={lado} position={[(lado * ANCHO) / 2, 0, (FONDO + FRENTE) / 2]} rotation={[0, -lado * (Math.PI / 2), 0]}>
          <mesh position={[0, ALTO / 2, 0]}>
            <planeGeometry args={[LARGO, ALTO]} />
            <meshStandardMaterial color={BLANCO} roughness={0.5} />
          </mesh>
          {/* Franja roja a lo largo de la pared. */}
          <mesh position={[0, 0.45, 0.01]}>
            <planeGeometry args={[LARGO, 0.18]} />
            <meshStandardMaterial color={ROJO} />
          </mesh>
        </group>
      ))}
      {/* Techo oscuro con paneles de luz. */}
      <mesh position={[0, ALTO, (FONDO + FRENTE) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ANCHO, LARGO]} />
        <meshStandardMaterial color={GRIS} roughness={0.9} />
      </mesh>
      {/* Paneles a los costados: la columna sobre el auto queda libre para la vista cenital. */}
      {LAMPARAS.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, ALTO - 0.03, z]}>
          <boxGeometry args={[1.6, 0.04, 1.1]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={2.2} />
        </mesh>
      ))}
    </group>
  );
}

/** Encabezado rojo del frente con su panel de luz, y postes rojos a los lados. */
function Frente() {
  return (
    <group position={[0, 0, FRENTE]}>
      <mesh position={[0, ALTO - 0.35, 0]}>
        <boxGeometry args={[ANCHO, 0.7, 0.25]} />
        <meshStandardMaterial color={ROJO} roughness={0.35} />
      </mesh>
      <mesh position={[0, ALTO - 0.75, -0.2]}>
        <boxGeometry args={[2.4, 0.06, 0.6]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={2.5} />
      </mesh>
      {[-1, 1].map((lado) => (
        <mesh key={lado} position={[(lado * ANCHO) / 2, ALTO / 2, 0]}>
          <boxGeometry args={[0.3, ALTO, 0.3]} />
          <meshStandardMaterial color={ROJO} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/** Gabinetes de herramientas con monitores sobre la pared izquierda. */
function Gabinetes() {
  return (
    <group position={[-ANCHO / 2 + 0.35, 0, 0]}>
      {[-4.6, -3.2, -1.8].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[0.6, 1.1, 1.25]} />
            <meshStandardMaterial color="#D9DCE0" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[0.31, 0.55, 0]}>
            <boxGeometry args={[0.02, 0.9, 1.1]} />
            <meshStandardMaterial color={GRIS} roughness={0.5} />
          </mesh>
          <mesh position={[-0.1, 1.95, 0]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[1.1, 0.65, 0.05]} />
            <meshStandardMaterial color={NEGRO} emissive="#1B2A3A" emissiveIntensity={0.8} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Pilas de llantas y un carro de herramientas del lado derecho. */
function Equipo() {
  return (
    <group position={[ANCHO / 2 - 0.7, 0, 0]}>
      {[-4.4, -3.6].map((z) => (
        <group key={z} position={[0, 0, z]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 0.17 + i * 0.32, 0]}>
              <cylinderGeometry args={[0.34, 0.34, 0.3, 24]} />
              <meshStandardMaterial color="#17181B" roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.1, 0.45, -1.6]}>
        <boxGeometry args={[0.7, 0.9, 1.0]} />
        <meshStandardMaterial color={ROJO} roughness={0.4} />
      </mesh>
      <mesh position={[-0.1, 0.25, 3.4]}>
        <boxGeometry args={[0.8, 0.5, 0.6]} />
        <meshStandardMaterial color="#4A4F59" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function BoxGarage() {
  return (
    <group>
      <Piso />
      <Paredes />
      <Frente />
      <Gabinetes />
      <Equipo />
    </group>
  );
}
