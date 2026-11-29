import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validarDatosCita } from './validarCita.js';

const valido = () => ({
  servicioId: 'corte',
  empleadoId: null,
  inicio: '2026-12-05T10:00:00-06:00',
  cliente: { nombre: 'Mario López', telefono: '2221112233', email: null },
});

const campos = (cuerpo) => validarDatosCita(cuerpo).errores.map((e) => e.campo);

describe('validarDatosCita: caso válido', () => {
  test('acepta el cuerpo de ejemplo de C5', () => {
    const { datos, errores } = validarDatosCita(valido());
    assert.deepEqual(errores, []);
    assert.equal(datos.servicioId, 'corte');
    assert.equal(datos.empleadoId, null);
    assert.equal(datos.inicio.toMillis(), Date.parse('2026-12-05T10:00:00-06:00'));
    assert.deepEqual(datos.cliente, { nombre: 'Mario López', telefono: '2221112233', email: null });
  });

  test('empleadoId ausente equivale a null (cualquiera disponible)', () => {
    const c = valido();
    delete c.empleadoId;
    assert.equal(validarDatosCita(c).datos.empleadoId, null);
  });

  test('acepta un empleado concreto, correo válido y zona UTC', () => {
    const c = valido();
    c.empleadoId = 'luis';
    c.cliente.email = ' mario@example.com ';
    c.inicio = '2026-12-05T16:00:00Z';
    const { datos, errores } = validarDatosCita(c);
    assert.deepEqual(errores, []);
    assert.equal(datos.empleadoId, 'luis');
    assert.equal(datos.cliente.email, 'mario@example.com');
  });

  test('el correo vacío o ausente es opcional', () => {
    for (const email of [undefined, null, '']) {
      const c = valido();
      c.cliente.email = email;
      assert.equal(validarDatosCita(c).datos.cliente.email, null);
    }
  });

  test('recorta espacios del nombre y del teléfono', () => {
    const c = valido();
    c.cliente.nombre = '  Mario  ';
    c.cliente.telefono = ' 2221112233 ';
    const { datos } = validarDatosCita(c);
    assert.equal(datos.cliente.nombre, 'Mario');
    assert.equal(datos.cliente.telefono, '2221112233');
  });

  test('el nombre puede tener 100 caracteres', () => {
    const c = valido();
    c.cliente.nombre = 'a'.repeat(100);
    assert.deepEqual(validarDatosCita(c).errores, []);
  });
});

describe('validarDatosCita: errores por campo', () => {
  test('el teléfono usa el mensaje de PROYECTO.md §8.2', () => {
    for (const telefono of ['222111223', '22211122334', '22211a2233', '', undefined, 2221112233]) {
      const c = valido();
      c.cliente.telefono = telefono;
      const { errores } = validarDatosCita(c);
      assert.deepEqual(errores, [
        { campo: 'cliente.telefono', mensaje: 'El teléfono debe tener 10 dígitos.' },
      ]);
    }
  });

  test('nombre vacío, solo espacios, ausente o de más de 100 caracteres', () => {
    for (const nombre of ['', '   ', undefined, 'a'.repeat(101), 42]) {
      const c = valido();
      c.cliente.nombre = nombre;
      assert.deepEqual(campos(c), ['cliente.nombre']);
    }
  });

  test('correo con formato inválido', () => {
    for (const email of ['mario', 'mario@', '@example.com', 'a b@example.com', 5]) {
      const c = valido();
      c.cliente.email = email;
      assert.deepEqual(campos(c), ['cliente.email']);
    }
  });

  test('servicioId ausente, vacío o no texto', () => {
    for (const servicioId of [undefined, '', '  ', 7]) {
      const c = valido();
      c.servicioId = servicioId;
      assert.deepEqual(campos(c), ['servicioId']);
    }
  });

  test('empleadoId que no es texto ni null', () => {
    for (const empleadoId of ['', 3, {}]) {
      const c = valido();
      c.empleadoId = empleadoId;
      assert.deepEqual(campos(c), ['empleadoId']);
    }
  });

  test('inicio sin zona, con otro formato o inexistente', () => {
    for (const inicio of [
      '2026-12-05T10:00:00',
      '2026-12-05',
      '05/12/2026 10:00',
      '2026-13-45T10:00:00-06:00',
      '2026-02-30T10:00:00-06:00',
      undefined,
      1764950400000,
    ]) {
      const c = valido();
      c.inicio = inicio;
      assert.deepEqual(campos(c), ['inicio'], String(inicio));
    }
  });

  test('reporta todos los errores juntos', () => {
    const { errores, datos } = validarDatosCita({ cliente: {} });
    assert.equal(datos, null);
    assert.deepEqual(errores.map((e) => e.campo).sort(), [
      'cliente.nombre',
      'cliente.telefono',
      'inicio',
      'servicioId',
    ]);
    assert.ok(errores.every((e) => e.mensaje.length > 5));
  });

  test('un cuerpo que no es objeto da un solo error', () => {
    for (const cuerpo of [null, undefined, 'texto', 42, []]) {
      assert.deepEqual(campos(cuerpo), ['cuerpo']);
    }
  });
});
