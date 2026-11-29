import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import barberia from '@agendakit/modelado/ejemplos/barberia.json' with { type: 'json' };
import consultorio from '@agendakit/modelado/ejemplos/consultorio.json' with { type: 'json' };
import { calcularHorarios } from './disponibilidad.js';

const AHORA = '2026-12-01T09:00:00-06:00';
const SABADO = '2026-12-05';
const DOMINGO = '2026-12-06';
const LUNES = '2026-12-07';
const MARTES = '2026-12-08';

const horas = (resultado) => resultado.map((h) => h.inicio.slice(11, 16));

const calcular = (parametros) =>
  calcularHorarios({ modelo: barberia, citasActivas: [], ahora: AHORA, ...parametros });

const cita = (empleadoId, inicio, fin, estado = 'confirmada') => ({
  empleadoId,
  inicio,
  fin,
  estado,
});

function esErrorDeParametros(e) {
  assert.equal(e.name, 'ErrorApi');
  assert.equal(e.estado, 422);
  assert.equal(e.codigo, 'PARAMETROS_INVALIDOS');
}

function congelar(objeto) {
  Object.values(objeto).forEach((v) => typeof v === 'object' && v !== null && congelar(v));
  return Object.freeze(objeto);
}

describe('PV-04 y horario propio del empleado', () => {
  test('PV-04: Ana, sábado, corte de 30 min: de 09:00 a 13:30', () => {
    const r = calcular({ servicioId: 'corte', empleadoId: 'ana', fecha: SABADO });
    const h = horas(r);
    assert.equal(h[0], '09:00');
    assert.equal(h.at(-1), '13:30');
    assert.equal(h.length, 19);
    assert.ok(r.every((x) => x.empleados.length === 1 && x.empleados[0] === 'ana'));
  });

  test('Luis hereda el horario general del sábado: de 09:00 a 17:30', () => {
    const h = horas(calcular({ servicioId: 'corte', empleadoId: 'luis', fecha: SABADO }));
    assert.equal(h[0], '09:00');
    assert.equal(h.at(-1), '17:30');
    assert.equal(h.length, 35);
  });

  test('un empleado con horario propio no trabaja los días que no lista', () => {
    assert.deepEqual(calcular({ servicioId: 'corte', empleadoId: 'ana', fecha: MARTES }), []);
    assert.ok(calcular({ servicioId: 'corte', empleadoId: 'luis', fecha: MARTES }).length > 0);
  });

  test('en el consultorio el Dr. Torres solo atiende lun, mié y vie de 10:00 a 16:00', () => {
    const modelo = consultorio;
    const lunes = calcularHorarios({
      modelo,
      servicioId: 'consulta',
      empleadoId: 'dr-torres',
      fecha: LUNES,
      citasActivas: [],
      ahora: AHORA,
    });
    assert.equal(horas(lunes)[0], '10:00');
    assert.equal(horas(lunes).at(-1), '15:30');
    const martes = calcularHorarios({
      modelo,
      servicioId: 'consulta',
      empleadoId: 'dr-torres',
      fecha: MARTES,
      citasActivas: [],
      ahora: AHORA,
    });
    assert.deepEqual(martes, []);
  });
});

describe('cualquiera disponible', () => {
  test('une a los empleados que ofrecen el servicio', () => {
    const r = calcular({ servicioId: 'corte', fecha: SABADO });
    const porHora = Object.fromEntries(r.map((x) => [x.inicio.slice(11, 16), x.empleados]));
    assert.deepEqual(porHora['09:00'], ['luis', 'ana']);
    assert.deepEqual(porHora['13:30'], ['luis', 'ana']);
    assert.deepEqual(porHora['14:00'], ['luis']);
    assert.equal(r.at(-1).inicio.slice(11, 16), '17:30');
  });

  test('empleadoId null, undefined o vacío significa cualquiera', () => {
    const esperado = calcular({ servicioId: 'corte', fecha: SABADO });
    for (const empleadoId of [null, undefined, '']) {
      assert.deepEqual(calcular({ servicioId: 'corte', empleadoId, fecha: SABADO }), esperado);
    }
  });

  test('solo cuentan los empleados que ofrecen el servicio (Ana no ofrece "completo")', () => {
    const r = calcular({ servicioId: 'completo', fecha: SABADO });
    assert.ok(r.every((x) => x.empleados.length === 1 && x.empleados[0] === 'luis'));
  });

  test('con varios empleados, las horas salen ordenadas y sin repetir', () => {
    const h = horas(calcular({ servicioId: 'corte', fecha: SABADO }));
    assert.deepEqual(h, [...h].sort());
    assert.equal(new Set(h).size, h.length);
  });
});

describe('duración del servicio y fin del bloque', () => {
  test('un servicio de 45 min no cabe al final: el último inicio es 17:15', () => {
    const h = horas(calcular({ servicioId: 'completo', empleadoId: 'luis', fecha: SABADO }));
    assert.equal(h.at(-1), '17:15');
    assert.ok(!h.includes('17:30'));
  });

  test('un servicio más largo que el bloque no genera horarios', () => {
    const modelo = structuredClone(barberia);
    modelo.horario = [{ dia: 'sab', inicio: '09:00', fin: '09:30' }];
    const base = { modelo, empleadoId: 'luis', fecha: SABADO, citasActivas: [], ahora: AHORA };
    assert.deepEqual(calcularHorarios({ ...base, servicioId: 'completo' }), []);
    assert.deepEqual(horas(calcularHorarios({ ...base, servicioId: 'corte' })), ['09:00']);
  });

  test('los horarios respetan intervaloMin (consultorio: cada 30 min)', () => {
    const r = calcularHorarios({
      modelo: consultorio,
      servicioId: 'limpieza',
      empleadoId: 'dra-ramirez',
      fecha: LUNES,
      citasActivas: [],
      ahora: AHORA,
    });
    assert.deepEqual(horas(r).slice(0, 3), ['09:00', '09:30', '10:00']);
    assert.equal(horas(r).at(-1), '17:00');
    assert.ok(horas(r).every((h) => ['00', '30'].includes(h.slice(3))));
  });

  test('en el consultorio, con dos empleados, el Dr. Torres aparece solo en su horario', () => {
    const r = calcularHorarios({
      modelo: consultorio,
      servicioId: 'consulta',
      fecha: LUNES,
      citasActivas: [],
      ahora: AHORA,
    });
    const porHora = Object.fromEntries(r.map((x) => [x.inicio.slice(11, 16), x.empleados]));
    assert.deepEqual(porHora['09:00'], ['dra-ramirez']);
    assert.deepEqual(porHora['10:00'], ['dra-ramirez', 'dr-torres']);
    assert.deepEqual(porHora['15:30'], ['dra-ramirez', 'dr-torres']);
    assert.deepEqual(porHora['16:00'], ['dra-ramirez']);
  });
});

describe('citas existentes', () => {
  const luis = cita('luis', '2026-12-05T10:00:00-06:00', '2026-12-05T10:30:00-06:00');

  test('una cita bloquea los horarios que se empalman, no los que solo la tocan', () => {
    const h = horas(
      calcular({ servicioId: 'corte', empleadoId: 'luis', fecha: SABADO, citasActivas: [luis] })
    );
    for (const ocupado of ['09:45', '10:00', '10:15']) assert.ok(!h.includes(ocupado), ocupado);
    for (const libre of ['09:30', '10:30']) assert.ok(h.includes(libre), libre);
  });

  test('una cita pendiente también bloquea', () => {
    const pendiente = { ...luis, estado: 'pendiente' };
    const h = horas(
      calcular({
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: SABADO,
        citasActivas: [pendiente],
      })
    );
    assert.ok(!h.includes('10:00'));
  });

  test('una cita cancelada no bloquea horario', () => {
    const cancelada = { ...luis, estado: 'cancelada' };
    const h = horas(
      calcular({
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: SABADO,
        citasActivas: [cancelada],
      })
    );
    assert.ok(h.includes('10:00'));
    assert.ok(h.includes('09:45'));
  });

  test('una cita completada no bloquea horario', () => {
    const completada = { ...luis, estado: 'completada' };
    const h = horas(
      calcular({
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: SABADO,
        citasActivas: [completada],
      })
    );
    assert.ok(h.includes('10:00'));
  });

  test('la cita de otro empleado no bloquea al elegido', () => {
    const deAna = cita('ana', '2026-12-05T10:00:00-06:00', '2026-12-05T10:30:00-06:00');
    const h = horas(
      calcular({ servicioId: 'corte', empleadoId: 'luis', fecha: SABADO, citasActivas: [deAna] })
    );
    assert.ok(h.includes('10:00'));
  });

  test('con cualquiera disponible, el horario sigue si queda un empleado libre', () => {
    const deAna = cita('ana', '2026-12-05T10:00:00-06:00', '2026-12-05T10:30:00-06:00');
    const r = calcular({ servicioId: 'corte', fecha: SABADO, citasActivas: [deAna] });
    const en10 = r.find((x) => x.inicio.slice(11, 16) === '10:00');
    assert.deepEqual(en10.empleados, ['luis']);
    const ambas = calcular({
      servicioId: 'corte',
      fecha: SABADO,
      citasActivas: [deAna, { ...luis }],
    });
    assert.ok(!horas(ambas).includes('10:00'));
  });

  test('las citas pueden venir en UTC o como Date: se comparan como instantes', () => {
    const enUtc = cita('luis', '2026-12-05T16:00:00Z', '2026-12-05T16:30:00Z');
    const comoDate = cita(
      'luis',
      new Date('2026-12-05T16:00:00Z'),
      new Date('2026-12-05T16:30:00Z')
    );
    for (const c of [enUtc, comoDate]) {
      const h = horas(
        calcular({ servicioId: 'corte', empleadoId: 'luis', fecha: SABADO, citasActivas: [c] })
      );
      assert.ok(!h.includes('10:00'));
      assert.ok(h.includes('10:30'));
    }
  });
});

describe('anticipación mínima y horarios pasados', () => {
  test('con anticipación de 2 h, el primer horario es ahora + 2 h exactos', () => {
    const h = horas(
      calcular({
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: SABADO,
        ahora: '2026-12-05T08:30:00-06:00',
      })
    );
    assert.equal(h[0], '10:30');
  });

  test('PV-06: con 1 hora de anticipación no se ofrece ese horario', () => {
    const h = horas(
      calcular({
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: SABADO,
        ahora: '2026-12-05T09:00:00-06:00',
      })
    );
    assert.ok(!h.includes('10:00'));
    assert.equal(h[0], '11:00');
  });

  test('hoy no se ofrecen horarios que ya pasaron', () => {
    const h = horas(
      calcular({
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: SABADO,
        ahora: '2026-12-05T15:00:00-06:00',
      })
    );
    assert.deepEqual(h, ['17:00', '17:15', '17:30']);
  });

  test('si ya no queda ningún horario hoy, devuelve una lista vacía', () => {
    const r = calcular({
      servicioId: 'corte',
      fecha: SABADO,
      ahora: '2026-12-05T18:30:00-06:00',
    });
    assert.deepEqual(r, []);
  });

  test('la anticipación del consultorio es de 24 h', () => {
    const base = {
      modelo: consultorio,
      servicioId: 'consulta',
      empleadoId: 'dra-ramirez',
      citasActivas: [],
      ahora: '2026-12-07T10:00:00-06:00',
    };
    assert.deepEqual(calcularHorarios({ ...base, fecha: LUNES }), []);
    assert.equal(horas(calcularHorarios({ ...base, fecha: MARTES }))[0], '10:00');
  });
});

describe('fechas fuera de rango y días sin horario', () => {
  test('la fecha límite (hoy + diasMaxAdelanto) todavía se acepta', () => {
    assert.doesNotThrow(() => calcular({ servicioId: 'corte', fecha: '2026-12-31' }));
  });

  test('un día después del límite de diasMaxAdelanto es un parámetro inválido', () => {
    assert.throws(
      () => calcular({ servicioId: 'corte', fecha: '2027-01-01' }),
      (e) => {
        esErrorDeParametros(e);
        assert.match(e.message, /hasta 30 días/);
        return true;
      }
    );
  });

  test('una fecha pasada es un parámetro inválido', () => {
    assert.throws(() => calcular({ servicioId: 'corte', fecha: '2026-11-30' }), /ya pasó/);
  });

  test('hoy se acepta aunque sea de noche en UTC (se usa la zona del negocio)', () => {
    const ahora = new Date('2026-12-06T04:00:00Z');
    assert.deepEqual(calcular({ servicioId: 'corte', fecha: SABADO, ahora }), []);
    assert.throws(() => calcular({ servicioId: 'corte', fecha: '2026-12-04', ahora }), /ya pasó/);
  });

  test('un día sin horario (lunes y domingo en la barbería) devuelve una lista vacía', () => {
    assert.deepEqual(calcular({ servicioId: 'corte', fecha: LUNES }), []);
    assert.deepEqual(calcular({ servicioId: 'corte', fecha: DOMINGO }), []);
  });
});

describe('parámetros inválidos (422 PARAMETROS_INVALIDOS)', () => {
  const casos = [
    ['servicio inexistente', { servicioId: 'tinte', fecha: SABADO }],
    ['servicio sin indicar', { servicioId: undefined, fecha: SABADO }],
    ['empleado inexistente', { servicioId: 'corte', empleadoId: 'pedro', fecha: SABADO }],
    [
      'empleado que no ofrece el servicio',
      { servicioId: 'completo', empleadoId: 'ana', fecha: SABADO },
    ],
    ['fecha con otro formato', { servicioId: 'corte', fecha: '05/12/2026' }],
    ['fecha que no existe', { servicioId: 'corte', fecha: '2026-13-45' }],
    ['fecha ausente', { servicioId: 'corte', fecha: undefined }],
  ];
  for (const [nombre, parametros] of casos) {
    test(nombre, () => {
      assert.throws(
        () => calcular(parametros),
        (e) => {
          esErrorDeParametros(e);
          assert.ok(e.message.length > 10);
          return true;
        }
      );
    });
  }
});

describe('forma del resultado y pureza', () => {
  test('cada horario es { inicio, empleados } con inicio ISO 8601 y zona del negocio', () => {
    const r = calcular({ servicioId: 'corte', fecha: SABADO });
    for (const h of r) {
      assert.deepEqual(Object.keys(h), ['inicio', 'empleados']);
      assert.match(h.inicio, /^2026-12-05T\d{2}:\d{2}:00-06:00$/);
      assert.ok(Array.isArray(h.empleados) && h.empleados.length > 0);
    }
  });

  test('no modifica sus argumentos y da el mismo resultado al repetirse', () => {
    const modelo = congelar(structuredClone(barberia));
    const citasActivas = congelar([
      cita('luis', '2026-12-05T10:00:00-06:00', '2026-12-05T10:30:00-06:00'),
    ]);
    const llamar = () =>
      calcularHorarios({
        modelo,
        servicioId: 'corte',
        fecha: SABADO,
        citasActivas,
        ahora: AHORA,
      });
    assert.deepEqual(llamar(), llamar());
  });

  test('sin citasActivas se asume que no hay citas', () => {
    const r = calcularHorarios({
      modelo: barberia,
      servicioId: 'corte',
      empleadoId: 'luis',
      fecha: SABADO,
      ahora: AHORA,
    });
    assert.equal(r.length, 35);
  });
});
