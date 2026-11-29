import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aPIM } from '@agendakit/modelado/transformaciones/aPIM.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { barberia } from '../../../modelado/transformaciones/pruebas/modelos.js';
import { validarCampo, validarCampos } from './validacion.js';

const nombre = { etiqueta: 'Nombre', tipoDato: 'texto', obligatorio: true, max: 100 };
const telefono = { etiqueta: 'Teléfono', tipoDato: 'telefono', obligatorio: true, max: 10 };
const email = { etiqueta: 'Correo electrónico', tipoDato: 'email', obligatorio: false, max: 120 };

test('obligatorios, teléfono de 10 dígitos y correo opcional', () => {
  assert.equal(validarCampo(nombre, ''), 'Escribe tu nombre.');
  assert.equal(validarCampo(nombre, '   '), 'Escribe tu nombre.');
  assert.equal(validarCampo(nombre, 'Mario'), null);
  assert.equal(
    validarCampo(nombre, 'x'.repeat(101)),
    'Tu nombre puede tener como máximo 100 caracteres.'
  );
  assert.equal(validarCampo(telefono, '222111223'), 'El teléfono debe tener 10 dígitos.');
  assert.equal(validarCampo(telefono, '222-111-2233'), 'El teléfono debe tener 10 dígitos.');
  assert.equal(validarCampo(telefono, '2221112233'), null);
  assert.equal(validarCampo(email, ''), null);
  assert.equal(
    validarCampo(email, 'mario@'),
    'Revisa el correo: debe tener la forma nombre@dominio.com.'
  );
  assert.equal(validarCampo(email, 'mario@correo.mx'), null);
});

test('valida los Campo del PSM con las props que vienen del PIM', () => {
  const psm = aPSM(aPIM(barberia, {}), 'movil');
  assert.deepEqual(validarCampos(psm, { 'cliente.nombre': 'Mario', 'cliente.telefono': '123' }), {
    'cliente.telefono': 'El teléfono debe tener 10 dígitos.',
  });
  assert.deepEqual(
    validarCampos(psm, { 'cliente.nombre': 'Mario', 'cliente.telefono': '2221112233' }),
    {}
  );
});
