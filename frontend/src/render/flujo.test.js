import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { aPIM } from '@agendakit/modelado/transformaciones/aPIM.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { barberia } from '../../../modelado/transformaciones/pruebas/modelos.js';
import {
  camposObligatorios,
  fechaHabil,
  fechaLarga,
  horaDe,
  nombreMes,
  pasoListo,
  pasosDe,
  semanasDelMes,
  sumarDias,
  ultimoAlcanzable,
} from './flujo.js';

const AHORA = { ahora: new Date('2026-12-01T18:00:00Z') };
const flujo = aPSM(aPIM(barberia, {}, AHORA), 'web');
const pasos = pasosDe(flujo);

describe('recorrido del flujo', () => {
  test('encuentra los pasos del Flujo en orden', () => {
    assert.deepEqual(
      pasos.map((p) => p.id),
      ['paso-servicio', 'paso-empleado', 'paso-horario', 'paso-datos', 'paso-confirmar']
    );
  });

  test('los campos obligatorios salen del PIM; el correo es opcional', () => {
    assert.deepEqual(camposObligatorios(pasos[2]), ['fecha', 'inicio']);
    assert.deepEqual(camposObligatorios(pasos[3]), ['cliente.nombre', 'cliente.telefono']);
  });

  test('"Cualquiera disponible" (null) cuenta como elección hecha', () => {
    assert.equal(pasoListo(pasos[1], {}), false);
    assert.equal(pasoListo(pasos[1], { empleadoId: null }), true);
  });

  test('solo se puede saltar hasta el primer paso pendiente', () => {
    assert.equal(ultimoAlcanzable(pasos, {}), 0);
    assert.equal(ultimoAlcanzable(pasos, { servicioId: 'corte', empleadoId: 'luis' }), 2);
    const todo = {
      servicioId: 'corte',
      empleadoId: null,
      fecha: '2026-12-05',
      inicio: '2026-12-05T10:00:00-06:00',
      'cliente.nombre': 'Mario',
      'cliente.telefono': '2221112233',
    };
    assert.equal(ultimoAlcanzable(pasos, todo), 4);
  });
});

describe('fechas', () => {
  const rango = { min: '2026-12-01', max: '2026-12-31', diasHabiles: ['mar', 'sab'] };

  test('fechaHabil respeta min, max y diasHabiles', () => {
    assert.equal(fechaHabil('2026-12-01', rango), true); // martes
    assert.equal(fechaHabil('2026-12-05', rango), true); // sábado
    assert.equal(fechaHabil('2026-12-07', rango), false); // lunes
    assert.equal(fechaHabil('2027-01-02', rango), false); // fuera de rango
  });

  test('textos en español', () => {
    assert.equal(fechaLarga('2026-12-05'), 'sábado 5 de diciembre');
    assert.equal(nombreMes(2026, 11), 'Diciembre de 2026');
    assert.equal(horaDe('2026-12-05T10:15:00-06:00'), '10:15');
    assert.equal(sumarDias('2026-12-31', 1), '2027-01-01');
  });

  test('las semanas del mes empiezan en lunes', () => {
    const semanas = semanasDelMes(2026, 11);
    assert.deepEqual(semanas[0], [
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    assert.ok(semanas.every((semana) => semana.length === 7));
  });
});
