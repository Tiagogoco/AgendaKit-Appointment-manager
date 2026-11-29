import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ESTADOS, TRANSICIONES, puedeTransicionar } from './transiciones.js';

const permitidas = new Set([
  'pendiente>confirmada',
  'pendiente>cancelada',
  'confirmada>completada',
  'confirmada>cancelada',
]);

describe('máquina de estados de la cita (PROYECTO.md §8.1)', () => {
  test('hay cuatro estados', () => {
    assert.deepEqual(ESTADOS, ['pendiente', 'confirmada', 'completada', 'cancelada']);
  });

  for (const desde of ESTADOS) {
    for (const hacia of ESTADOS) {
      const esperado = permitidas.has(`${desde}>${hacia}`);
      test(`${desde} → ${hacia}: ${esperado ? 'permitida' : 'no permitida'}`, () => {
        assert.equal(puedeTransicionar(desde, hacia), esperado);
      });
    }
  }

  test('completada y cancelada son estados finales', () => {
    assert.deepEqual(TRANSICIONES.completada, []);
    assert.deepEqual(TRANSICIONES.cancelada, []);
  });

  test('un estado desconocido nunca permite una transición', () => {
    assert.equal(puedeTransicionar('archivada', 'confirmada'), false);
    assert.equal(puedeTransicionar('pendiente', 'archivada'), false);
    assert.equal(puedeTransicionar(undefined, undefined), false);
  });
});
