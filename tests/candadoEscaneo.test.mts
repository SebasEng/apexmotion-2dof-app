import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CANDADO_LIBRE, intentarTomar, liberar, MS_IGNORAR_MISMO_QR, type Candado } from '../src/features/checkin/candadoEscaneo.ts';

const QR = 'apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP';
const OTRO = 'apexmotion://cabina?v=1&id=CAB-01&k=r7Qm2xV9pLk4TzW8nB3sHd';

/** Simula N eventos de la cámara y cuenta cuántos se procesan (= llamadas a la red). */
function eventos(inicial: Candado, payloads: string[], ahora: number) {
  let c = inicial;
  let llamadas = 0;
  for (const p of payloads) {
    const r = intentarTomar(c, p, ahora);
    c = r.siguiente;
    if (r.tomar) llamadas += 1;
  }
  return { llamadas, candado: c };
}

describe('candado de escaneo', () => {
  it('10 eventos seguidos del mismo QR disparan UNA sola llamada', () => {
    // Arrange
    const rafaga = Array.from({ length: 10 }, () => QR);
    // Act
    const { llamadas } = eventos(CANDADO_LIBRE, rafaga, 1000);
    // Assert
    assert.equal(llamadas, 1);
  });

  it('mientras verifica, ni siquiera otro QR dispara una segunda llamada', () => {
    const { llamadas } = eventos(CANDADO_LIBRE, [QR, OTRO, QR, OTRO], 1000);
    assert.equal(llamadas, 1);
  });

  it('al reintentar, el mismo QR se ignora unos segundos y luego vuelve a contar', () => {
    // Arrange
    const tras = eventos(CANDADO_LIBRE, [QR], 1000).candado;
    const liberado = liberar(tras, 2000);
    // Act
    const pronto = intentarTomar(liberado, QR, 2000 + MS_IGNORAR_MISMO_QR - 1);
    const despues = intentarTomar(liberado, QR, 2000 + MS_IGNORAR_MISMO_QR);
    // Assert
    assert.equal(pronto.tomar, false);
    assert.equal(despues.tomar, true);
  });

  it('al reintentar, un QR distinto se procesa de inmediato', () => {
    const liberado = liberar(eventos(CANDADO_LIBRE, [QR], 1000).candado, 2000);
    assert.equal(intentarTomar(liberado, OTRO, 2001).tomar, true);
  });

  it('no muta el candado recibido', () => {
    const copia = structuredClone(CANDADO_LIBRE);
    intentarTomar(CANDADO_LIBRE, QR, 1);
    liberar(CANDADO_LIBRE, 1);
    assert.deepEqual(CANDADO_LIBRE, copia);
  });
});
