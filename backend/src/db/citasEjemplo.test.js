import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import barberia from '@agendakit/modelado/ejemplos/barberia.json' with { type: 'json' };
import consultorio from '@agendakit/modelado/ejemplos/consultorio.json' with { type: 'json' };
import {
  construirCitas,
  lunesDeLaSemana,
  plantillasBarberia,
  plantillasConsultorio,
} from './citasEjemplo.js';

const ZONA = 'America/Mexico_City';
const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];

const casos = [
  ['barbería', barberia, plantillasBarberia],
  ['consultorio', consultorio, plantillasConsultorio],
];

function local(instante) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: ZONA,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instante)
      .map((p) => [p.type, p.value])
  );
  const dia = DIAS[['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(partes.weekday)];
  return { dia, hora: `${partes.hour}:${partes.minute}` };
}

const ahoraMiercoles = new Date('2026-12-02T18:00:00Z');

describe('lunesDeLaSemana', () => {
  test('un domingo pertenece a la semana que empezó el lunes anterior', () => {
    const lunes = lunesDeLaSemana(new Date('2026-11-29T20:00:00Z'), ZONA);
    assert.equal(lunes.toISOString().slice(0, 10), '2026-11-23');
  });

  test('usa la fecha de la zona del negocio, no la de UTC', () => {
    const lunes = lunesDeLaSemana(new Date('2026-11-30T03:00:00Z'), ZONA);
    assert.equal(lunes.toISOString().slice(0, 10), '2026-11-23');
  });
});

for (const [nombre, modelo, plantillas] of casos) {
  describe(`citas de ejemplo: ${nombre}`, () => {
    const citas = construirCitas(modelo, plantillas, ahoraMiercoles);

    test('son entre 5 y 10', () => {
      assert.ok(citas.length >= 5 && citas.length <= 10);
    });

    test('fin = inicio + duración del servicio y el nombre es el del modelo', () => {
      for (const c of citas) {
        const s = modelo.servicios.find((x) => x.id === c.servicioId);
        assert.equal(c.fin - c.inicio, s.duracionMin * 60000);
        assert.equal(c.servicioNombre, s.nombre);
      }
    });

    test('el empleado ofrece el servicio (RD-01)', () => {
      for (const c of citas) {
        const e = modelo.empleados.find((x) => x.id === c.empleadoId);
        assert.ok(e.servicios.includes(c.servicioId), `${c.empleadoId} / ${c.servicioId}`);
      }
    });

    test('caen completas dentro del horario del empleado o del general (RD-02)', () => {
      for (const c of citas) {
        const e = modelo.empleados.find((x) => x.id === c.empleadoId);
        const bloques = e.horario.length > 0 ? e.horario : modelo.horario;
        const { dia, hora } = local(c.inicio);
        const fin = local(c.fin).hora;
        assert.ok(
          bloques.some((b) => b.dia === dia && b.inicio <= hora && fin <= b.fin),
          `${c.empleadoId} ${dia} ${hora}-${fin}`
        );
      }
    });

    test('empiezan en un múltiplo de intervaloMin', () => {
      for (const c of citas) {
        const minutos = Number(local(c.inicio).hora.slice(3));
        assert.equal(minutos % modelo.reglas.intervaloMin, 0);
      }
    });

    test('no se empalman citas activas del mismo empleado (RD-03)', () => {
      const activas = citas.filter((c) => c.estado === 'pendiente' || c.estado === 'confirmada');
      for (const a of activas) {
        for (const b of activas) {
          if (a === b || a.empleadoId !== b.empleadoId) continue;
          assert.ok(a.fin <= b.inicio || b.fin <= a.inicio);
        }
      }
    });

    test('todas caen en la semana actual', () => {
      const lunes = lunesDeLaSemana(ahoraMiercoles, ZONA).getTime() + 6 * 3600000;
      for (const c of citas) {
        assert.ok(c.inicio.getTime() >= lunes - 1);
        assert.ok(c.inicio.getTime() < lunes + 7 * 86400000);
      }
    });

    test('las ya pasadas quedan completadas, salvo las canceladas', () => {
      for (const c of citas) {
        if (c.fin < ahoraMiercoles) assert.ok(['completada', 'cancelada'].includes(c.estado));
        else assert.notEqual(c.estado, 'completada');
      }
    });
  });
}

test('las citas futuras conservan el estado de su plantilla', () => {
  const lunesTemprano = new Date('2026-11-23T14:00:00Z');
  const citas = construirCitas(barberia, plantillasBarberia, lunesTemprano);
  assert.deepEqual(
    citas.map((c) => c.estado),
    plantillasBarberia.map((p) => p.estado)
  );
});
