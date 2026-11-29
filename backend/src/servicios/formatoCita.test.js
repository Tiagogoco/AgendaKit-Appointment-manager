import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aCitaDelPanel } from './formatoCita.js';

const modelo = {
  negocio: { zonaHoraria: 'America/Mexico_City' },
  empleados: [{ id: 'luis', nombre: 'Luis' }],
};

const fila = {
  id: 42,
  estado: 'pendiente',
  inicio: new Date('2026-12-05T16:00:00Z'),
  fin: new Date('2026-12-05T16:30:00Z'),
  servicio_id: 'corte',
  servicio_nombre: 'Corte clásico',
  empleado_id: 'luis',
  cliente_nombre: 'Mario López',
  cliente_telefono: '2221112233',
  cliente_email: null,
};

test('tiene exactamente la forma de la cita de C5', () => {
  assert.deepEqual(aCitaDelPanel(fila, modelo), {
    id: 42,
    estado: 'pendiente',
    inicio: '2026-12-05T10:00:00-06:00',
    fin: '2026-12-05T10:30:00-06:00',
    servicio: { id: 'corte', nombre: 'Corte clásico' },
    empleado: { id: 'luis', nombre: 'Luis' },
    cliente: { nombre: 'Mario López', telefono: '2221112233', email: null },
  });
});

test('el nombre del servicio sale de la cita guardada, no del modelo', () => {
  const r = aCitaDelPanel(
    { ...fila, servicio_id: 'ya-no-existe', servicio_nombre: 'Tinte' },
    modelo
  );
  assert.deepEqual(r.servicio, { id: 'ya-no-existe', nombre: 'Tinte' });
});

test('si el empleado ya no está en el modelo se usa su id como nombre', () => {
  const r = aCitaDelPanel({ ...fila, empleado_id: 'pedro' }, modelo);
  assert.deepEqual(r.empleado, { id: 'pedro', nombre: 'pedro' });
});
