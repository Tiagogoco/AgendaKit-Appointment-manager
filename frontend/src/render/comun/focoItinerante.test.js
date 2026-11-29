import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indiceTab } from './focoItinerante.js';

test('una sola parada de Tab: la fecha elegida o, si no hay, la primera habilitada', () => {
  const fechas = ['2026-12-01', '2026-12-02', '2026-12-03'];
  const conElegida = indiceTab(fechas, '2026-12-02');
  assert.deepEqual(fechas.map(conElegida), [-1, 0, -1]);

  const sinElegida = indiceTab(fechas, undefined, (f) => f !== '2026-12-01');
  assert.deepEqual(fechas.map(sinElegida), [-1, 0, -1]);
});
