import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hoyEnZona, minutosDe, rangoTexto, registroDeCita, semanaDe } from './citas.js';

test('la semana va de lunes a domingo', () => {
  assert.deepEqual(semanaDe('2026-12-05'), [
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
  ]);
  assert.equal(semanaDe('2026-11-30')[0], '2026-11-30');
  assert.equal(semanaDe('2026-12-06')[0], '2026-11-30');
});

test('"hoy" se calcula en la zona del negocio', () => {
  assert.equal(hoyEnZona('America/Mexico_City', new Date('2026-12-02T03:00:00Z')), '2026-12-01');
});

test('textos de rango', () => {
  assert.equal(rangoTexto('dia', '2026-12-05'), 'Sábado 5 de diciembre');
  assert.equal(
    rangoTexto('semana', '2026-12-05'),
    'Semana del lunes 30 de noviembre al domingo 6 de diciembre'
  );
});

test('registro de una cita de C5', () => {
  const registro = registroDeCita({
    id: 42,
    estado: 'pendiente',
    inicio: '2026-12-05T10:00:00-06:00',
    fin: '2026-12-05T10:30:00-06:00',
    servicio: { id: 'corte', nombre: 'Corte clásico' },
    empleado: { id: 'luis', nombre: 'Luis' },
    cliente: { nombre: 'Mario López', telefono: '2221112233', email: null },
  });
  assert.equal(registro.hora, '10:00–10:30');
  assert.equal(registro.diaTexto, 'sáb 5');
  assert.equal(registro.cliente, 'Mario López');
  assert.equal(minutosDe(registro.inicio), 600);
});
