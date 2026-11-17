import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { esPermitida } from '../src/components/escena3d/web/guardiaRed.ts';

const ORIGEN_DEV = 'http://192-168-1-188.nip.io:8081';

describe('guardia de red del túnel 3D', () => {
  it('permite el bundle y car.glb del mismo origen', () => {
    // Arrange
    const glb = new URL('/assets/?unstable_path=.%2Fassets%2Fmodels%2Fcar.glb', ORIGEN_DEV);
    // Act / Assert
    assert.equal(esPermitida(glb, ORIGEN_DEV), true);
  });

  it('permite texturas blob:/data: y la build embebida en file:', () => {
    for (const u of ['blob:http://x/123', 'data:image/webp;base64,AAAA', 'file:///android_asset/www.bundle/car.glb']) {
      assert.equal(esPermitida(new URL(u), ORIGEN_DEV), true, u);
    }
  });

  it('bloquea los CDN que drei menciona y cualquier otro origen', () => {
    const remotas = [
      'https://www.gstatic.com/draco/versioned/decoders/1.5.5/draco_decoder.js',
      'https://raw.githack.com/pmndrs/drei-assets/x/hdri/studio.hdr',
      'https://cdn.jsdelivr.net/gh/pmndrs/drei-assets@master/matcaps.json',
      'https://unpkg.com/detect-gpu@5.0.70/dist/benchmarks',
      'http://192-168-1-188.nip.io:9999/otro-puerto',
    ];
    for (const u of remotas) assert.equal(esPermitida(new URL(u), ORIGEN_DEV), false, u);
  });
});
