import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { interpretarRespuesta, validarPayloadQr } from '../src/features/checkin/protocolo.ts';

type CasoQr = { archivo: string; payload: string; esperado: string };
const QRS: CasoQr[] = JSON.parse(readFileSync(new URL('../docs/qrs-prueba/qrs_prueba.json', import.meta.url), 'utf8'));

// Los QRs 01-05 tienen formato correcto (04 y 05 los rechaza el servidor); 06 y 07 se rechazan sin red.
const PASAN_FILTRO_CLIENTE = new Set(['01_CAB-01_valido.png', '02_CAB-02_valido.png', '03_CAB-03_mantenimiento.png', '04_CAB-02_firma_falsa.png', '05_CAB-99_inexistente.png']);

describe('validarPayloadQr (antes de la red)', () => {
  for (const qr of QRS) {
    it(`${qr.archivo}: ${PASAN_FILTRO_CLIENTE.has(qr.archivo) ? 'pasa al servidor' : 'se rechaza sin consultar'}`, () => {
      // Arrange
      const esperado = PASAN_FILTRO_CLIENTE.has(qr.archivo);
      // Act
      const resultado = validarPayloadQr(qr.payload);
      // Assert
      assert.equal(resultado.ok, esperado);
    });
  }

  it('extrae el id de la cabina', () => {
    const resultado = validarPayloadQr('apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP');
    assert.deepEqual(resultado, { ok: true, payload: 'apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP', cabinaId: 'CAB-02' });
  });

  it('rechaza variantes peligrosas o mal formadas', () => {
    const malos: unknown[] = [
      'apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP\n',
      'apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP&x=1',
      'apexmotion://cabina?v=2&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMvP',
      'apexmotion://cabina?v=1&id=cab-02&k=F5yUc8JqN1eXa6RtG0wMvP',
      'apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0wMv',
      "apexmotion://cabina?v=1&id=CAB-02&k=F5yUc8JqN1eXa6RtG0w';--",
      'x'.repeat(500),
      null,
      42,
    ];
    for (const m of malos) assert.equal(validarPayloadQr(m).ok, false, `debió rechazar ${String(m).slice(0, 40)}`);
  });
});

describe('interpretarRespuesta (después de la red)', () => {
  it('acepta un valido completo', () => {
    const datos = {
      estado: 'valido',
      cabina_id: 'CAB-02',
      reserva: { id: '5f0c1f7e-6a9b-4b7e-9d2a-1c3e5a7b9d11', inicia: '2026-11-16T23:55:00+00:00', termina: '2026-11-17T00:25:00+00:00' },
      pista: { id: 'hermanos-rodriguez', nombre: 'Autódromo Hermanos Rodríguez', nombre_corto: 'Hnos. Rodríguez', codigo_pais: 'MX', vueltas: 71 },
    };
    const r = interpretarRespuesta(datos);
    assert.equal(r.estado, 'valido');
  });

  it('acepta los estados sin reserva', () => {
    for (const estado of ['expirado', 'ajena', 'sin_reserva', 'mantenimiento']) {
      assert.equal(interpretarRespuesta({ estado, cabina_id: 'CAB-01' }).estado, estado);
    }
  });

  it('convierte cualquier forma inesperada en invalido', () => {
    const raros: unknown[] = [null, 'valido', { estado: 'hackeado' }, { estado: 'valido', cabina_id: 'CAB-02' }, { estado: 'ajena', cabina_id: '<script>' }];
    for (const r of raros) assert.deepEqual(interpretarRespuesta(r), { estado: 'invalido' });
  });
});

describe('sin_reserva con próxima reserva', () => {
  it('acepta la reserva futura que informa el servidor', () => {
    // Arrange
    const datos = {
      estado: 'sin_reserva',
      cabina_id: 'CAB-01',
      proxima: { inicia: '2026-11-18T00:00:00+00:00', termina: '2026-11-18T00:30:00+00:00', abre_checkin: '2026-11-17T23:50:00+00:00' },
    };
    // Act
    const r = interpretarRespuesta(datos);
    // Assert
    assert.equal(r.estado, 'sin_reserva');
    assert.equal(r.estado === 'sin_reserva' ? r.proxima?.inicia : null, '2026-11-18T00:00:00+00:00');
  });

  it('proxima null (sin reservas futuras) también es válida', () => {
    const r = interpretarRespuesta({ estado: 'sin_reserva', cabina_id: 'CAB-01', proxima: null });
    assert.equal(r.estado, 'sin_reserva');
  });

  it('una proxima mal formada invalida toda la respuesta', () => {
    const r = interpretarRespuesta({ estado: 'sin_reserva', cabina_id: 'CAB-01', proxima: { inicia: 'mañana' } });
    assert.deepEqual(r, { estado: 'invalido' });
  });
});
