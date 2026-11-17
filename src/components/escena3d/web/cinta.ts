// Lado WEB. Cinta plana sobre el piso a lo largo de una curva cerrada (asfalto y bordes de la pista).
// Las líneas gruesas de drei miran siempre a la cámara y se encimaban entre sí; esto es geometría real.
import { BufferAttribute, BufferGeometry, Vector3, type Curve } from 'three';

const ARRIBA = new Vector3(0, 1, 0);

export function crearCinta(curva: Curve<Vector3>, ancho: number, y: number, muestras: number): BufferGeometry {
  const posiciones = new Float32Array((muestras + 1) * 2 * 3);
  const indices: number[] = [];
  const lateral = new Vector3();

  for (let i = 0; i <= muestras; i += 1) {
    const u = i / muestras;
    const p = curva.getPointAt(u % 1);
    lateral.copy(curva.getTangentAt(u % 1)).cross(ARRIBA).normalize().multiplyScalar(ancho / 2);
    posiciones.set([p.x - lateral.x, y, p.z - lateral.z, p.x + lateral.x, y, p.z + lateral.z], i * 6);
    if (i < muestras) {
      const a = i * 2;
      // Dos triángulos por tramo, con la cara hacia arriba.
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(posiciones, 3));
  geometria.setIndex(indices);
  geometria.computeVertexNormals();
  return geometria;
}
