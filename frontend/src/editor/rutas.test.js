import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  conElemento,
  conValor,
  erroresPorRuta,
  idDeRuta,
  partesDeRuta,
  seccionDeRuta,
  sinElemento,
} from './rutas.js';

test('las rutas de C2 se separan en partes', () => {
  assert.deepEqual(partesDeRuta('servicios[0].duracionMin'), ['servicios', 0, 'duracionMin']);
  assert.deepEqual(partesDeRuta('empleados[1].horario[0].fin'), [
    'empleados',
    1,
    'horario',
    0,
    'fin',
  ]);
  assert.equal(idDeRuta('servicios[0].duracionMin'), 'ed-servicios-0-duracionMin');
});

test('cada ruta lleva a su pestaña; las desconocidas, a JSON', () => {
  assert.equal(seccionDeRuta('servicios[0].duracionMin'), 'servicios');
  assert.equal(seccionDeRuta('reglas.intervaloMin'), 'reglas');
  assert.equal(seccionDeRuta('metamodelo'), 'json');
  assert.equal(seccionDeRuta('(modelo)'), 'json');
});

test('editar no modifica el modelo original', () => {
  const modelo = Object.freeze({ servicios: Object.freeze([Object.freeze({ precio: 1 })]) });
  const nuevo = conValor(modelo, ['servicios', 0, 'precio'], 2);
  assert.equal(nuevo.servicios[0].precio, 2);
  assert.equal(modelo.servicios[0].precio, 1);
  assert.deepEqual(conElemento(modelo, ['servicios'], { precio: 3 }).servicios.length, 2);
  assert.deepEqual(sinElemento(modelo, ['servicios'], 0).servicios, []);
});

test('errores agrupados por ruta', () => {
  assert.deepEqual(
    erroresPorRuta([
      { ruta: 'a', mensaje: 'x' },
      { ruta: 'a', mensaje: 'y' },
    ]),
    { a: ['x', 'y'] }
  );
});
