import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FONDO_TEMA, acentoLegible, contraste } from './color.js';

test('aclara un color oscuro del modelo hasta 3:1 contra el fondo', () => {
  const { primario } = acentoLegible('#1F2937'); // barbería
  assert.ok(contraste('#1F2937', FONDO_TEMA) < 3);
  assert.ok(contraste(primario, FONDO_TEMA) >= 3);
});

test('no toca un color que ya se lee bien', () => {
  assert.equal(acentoLegible('#22D3EE').primario, '#22d3ee');
});

test('el texto del botón tiene contraste AA (4.5:1) sobre el primario', () => {
  for (const color of ['#1F2937', '#0F766E', '#0E7490', '#22D3EE', '#B91C1C', '#FACC15']) {
    const { primario, texto } = acentoLegible(color);
    assert.ok(contraste(primario, texto) >= 4.5, `${color} → ${primario} / ${texto}`);
  }
});

test('dos colores distintos siguen dando acentos distintos (PV-08)', () => {
  assert.notEqual(acentoLegible('#1F2937').primario, acentoLegible('#0F766E').primario);
});

test('un color inválido cae al acento neutral', () => {
  assert.equal(acentoLegible('azul').primario, '#e4e4e7');
});
