import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarModelo } from './validarModelo.js';
import * as r from './restricciones.js';

const base = () =>
  structuredClone({
    metamodelo: 'agendakit/1.0',
    negocio: {
      id: 'barberia-el-filo',
      nombre: 'Barbería El Filo',
      tipo: 'barberia',
      zonaHoraria: 'America/Mexico_City',
      telefono: '2221234567',
    },
    horario: [
      { dia: 'mar', inicio: '10:00', fin: '20:00' },
      { dia: 'mie', inicio: '10:00', fin: '20:00' },
      { dia: 'jue', inicio: '10:00', fin: '20:00' },
      { dia: 'vie', inicio: '10:00', fin: '21:00' },
      { dia: 'sab', inicio: '09:00', fin: '18:00' },
    ],
    servicios: [
      { id: 'corte', nombre: 'Corte clásico', duracionMin: 30, precio: 150 },
      { id: 'barba', nombre: 'Arreglo de barba', duracionMin: 15, precio: 80 },
      { id: 'completo', nombre: 'Corte + barba', duracionMin: 45, precio: 210 },
    ],
    empleados: [
      { id: 'luis', nombre: 'Luis', servicios: ['corte', 'barba', 'completo'], horario: [] },
      {
        id: 'ana',
        nombre: 'Ana',
        servicios: ['corte'],
        horario: [{ dia: 'sab', inicio: '09:00', fin: '14:00' }],
      },
    ],
    reglas: {
      anticipacionMinHoras: 2,
      diasMaxAdelanto: 30,
      intervaloMin: 15,
      permitirElegirEmpleado: true,
    },
    presentacion: {
      colorPrimario: '#1F2937',
      mensajeBienvenida: 'Agenda tu corte en menos de un minuto.',
    },
  });

const reglas = (modelo) => validarModelo(modelo).errores.map((e) => e.regla);

describe('validarModelo: caso válido y contrato C2', () => {
  test('el modelo de PROYECTO.md §4.3 es válido', () => {
    assert.deepEqual(validarModelo(base()), { valido: true, errores: [] });
  });

  test('descripcion opcional en el servicio es válida', () => {
    const m = base();
    m.servicios[0].descripcion = 'Incluye lavado';
    assert.equal(validarModelo(m).valido, true);
  });

  test('cada error tiene ruta, regla y mensaje en texto', () => {
    const m = base();
    m.servicios[0].duracionMin = 20;
    const { valido, errores } = validarModelo(m);
    assert.equal(valido, false);
    for (const e of errores) {
      assert.deepEqual(Object.keys(e).sort(), ['mensaje', 'regla', 'ruta']);
      assert.ok(e.ruta && e.regla && e.mensaje.length > 10);
    }
  });

  test('una entrada que no es objeto da un error de esquema', () => {
    for (const entrada of [null, 42, 'texto', []]) {
      const { valido, errores } = validarModelo(entrada);
      assert.equal(valido, false);
      assert.equal(errores[0].regla, 'schema');
    }
  });
});

describe('validarModelo: errores de esquema (regla "schema")', () => {
  test('sin servicios', () => {
    const m = base();
    delete m.servicios;
    const [e] = validarModelo(m).errores;
    assert.equal(e.regla, 'schema');
    assert.equal(e.ruta, 'servicios');
    assert.match(e.mensaje, /Falta el campo "servicios"/);
  });

  test('servicios vacío', () => {
    const m = base();
    m.servicios = [];
    const [e] = validarModelo(m).errores;
    assert.equal(e.ruta, 'servicios');
    assert.match(e.mensaje, /al menos 1 elemento\. Agrega uno/);
  });

  test('tipo de negocio inexistente', () => {
    const m = base();
    m.negocio.tipo = 'pizzeria';
    const [e] = validarModelo(m).errores;
    assert.equal(e.ruta, 'negocio.tipo');
    assert.match(e.mensaje, /barberia, consultorio, estetica, estudio, otro/);
  });

  test('propiedad desconocida', () => {
    const m = base();
    m.negocio.slogan = 'x';
    const [e] = validarModelo(m).errores;
    assert.equal(e.ruta, 'negocio.slogan');
    assert.match(e.mensaje, /no existe en el metamodelo/);
  });

  test('teléfono, color y hora con formato incorrecto', () => {
    const m = base();
    m.negocio.telefono = '222123';
    m.presentacion.colorPrimario = '1F2937';
    m.horario[0].inicio = '25:00';
    const errores = validarModelo(m).errores;
    assert.deepEqual(errores.map((e) => e.ruta).sort(), [
      'horario[0].inicio',
      'negocio.telefono',
      'presentacion.colorPrimario',
    ]);
    assert.ok(errores.every((e) => e.regla === 'schema'));
  });

  test('empleado sin horario pide una lista vacía', () => {
    const m = base();
    delete m.empleados[0].horario;
    const [e] = validarModelo(m).errores;
    assert.equal(e.ruta, 'empleados[0].horario');
    assert.match(e.mensaje, /"horario": \[\]/);
    assert.match(e.mensaje, /de "Luis"/);
  });

  test('tipo de dato incorrecto', () => {
    const m = base();
    m.reglas.permitirElegirEmpleado = 'si';
    const [e] = validarModelo(m).errores;
    assert.equal(e.ruta, 'reglas.permitirElegirEmpleado');
    assert.match(e.mensaje, /verdadero o falso/);
  });

  test('intervalo y adelanto fuera de rango los rechaza el esquema', () => {
    const m = base();
    m.reglas.intervaloMin = 20;
    m.reglas.diasMaxAdelanto = 91;
    assert.deepEqual(
      validarModelo(m)
        .errores.map((e) => e.ruta)
        .sort(),
      ['reglas.diasMaxAdelanto', 'reglas.intervaloMin']
    );
  });

  test('las restricciones solo corren si el esquema pasa', () => {
    const m = base();
    m.negocio.tipo = 'pizzeria';
    m.servicios[1].id = 'corte';
    assert.deepEqual(reglas(m), ['schema']);
  });
});

describe('restricciones semánticas', () => {
  test('duracionValida: PV-07, duracionMin 20 (regla y ruta del contrato C2)', () => {
    const m = base();
    m.servicios[0].duracionMin = 20;
    assert.deepEqual(validarModelo(m).errores, [
      {
        ruta: 'servicios[0].duracionMin',
        regla: 'duracionValida',
        mensaje:
          'La duración de "Corte clásico" debe ser múltiplo de 15 minutos (por ejemplo 15, 30 o 45).',
      },
    ]);
  });

  test('duracionValida: acepta 15, 30, 45 y 60', () => {
    const m = base();
    for (const d of [15, 30, 45, 60]) {
      m.servicios[0].duracionMin = d;
      assert.deepEqual(r.duracionValida(m), []);
    }
  });

  test('precioNoNegativo: el precio negativo es inválido y 0 es válido', () => {
    const m = base();
    m.servicios[0].precio = 0;
    assert.deepEqual(r.precioNoNegativo(m), []);
    m.servicios[0].precio = -1;
    const [e] = r.precioNoNegativo(m);
    assert.equal(e.regla, 'precioNoNegativo');
    assert.equal(e.ruta, 'servicios[0].precio');
    assert.match(e.mensaje, /Usa 0/);
  });

  test('rangoValido: horario general con fin antes del inicio', () => {
    const m = base();
    m.horario[0] = { dia: 'mar', inicio: '20:00', fin: '10:00' };
    const errores = validarModelo(m).errores;
    assert.equal(errores[0].regla, 'rangoValido');
    assert.equal(errores[0].ruta, 'horario[0].fin');
    assert.match(errores[0].mensaje, /martes de 20:00 a 10:00/);
  });

  test('rangoValido: bloque de empleado con inicio igual al fin', () => {
    const m = base();
    m.empleados[1].horario[0] = { dia: 'sab', inicio: '10:00', fin: '10:00' };
    const errores = r.rangoValido(m);
    assert.equal(errores.length, 1);
    assert.equal(errores[0].ruta, 'empleados[1].horario[0].fin');
    assert.match(errores[0].mensaje, /"Ana"/);
  });

  test('idsServicioUnicos', () => {
    const m = base();
    m.servicios[2].id = 'corte';
    const errores = r.idsServicioUnicos(m);
    assert.equal(errores.length, 1);
    assert.equal(errores[0].regla, 'idsServicioUnicos');
    assert.equal(errores[0].ruta, 'servicios[2].id');
    assert.match(errores[0].mensaje, /"corte" está repetido/);
  });

  test('idsEmpleadoUnicos', () => {
    const m = base();
    m.empleados[1].id = 'luis';
    const errores = r.idsEmpleadoUnicos(m);
    assert.equal(errores.length, 1);
    assert.equal(errores[0].regla, 'idsEmpleadoUnicos');
    assert.equal(errores[0].ruta, 'empleados[1].id');
  });

  test('servicioConEmpleado: servicio que nadie ofrece', () => {
    const m = base();
    m.empleados[0].servicios = ['corte', 'barba'];
    const errores = validarModelo(m).errores;
    assert.equal(errores.length, 1);
    assert.equal(errores[0].regla, 'servicioConEmpleado');
    assert.equal(errores[0].ruta, 'servicios[2].id');
    assert.match(errores[0].mensaje, /"Corte \+ barba"/);
  });

  test('serviciosExisten: mensaje del ejemplo de PROYECTO.md §4.2', () => {
    const m = base();
    m.empleados[1].servicios = ['tinte'];
    const errores = r.serviciosExisten(m);
    assert.deepEqual(errores, [
      {
        ruta: 'empleados[1].servicios[0]',
        regla: 'serviciosExisten',
        mensaje:
          'El empleado "Ana" ofrece el servicio "tinte", pero ese servicio no existe. Créalo o quítalo de la lista de Ana.',
      },
    ]);
  });

  test('horarioDentroDelGeneral: el empleado excede el horario del día', () => {
    const m = base();
    m.empleados[1].horario[0] = { dia: 'sab', inicio: '09:00', fin: '19:00' };
    const errores = validarModelo(m).errores;
    assert.equal(errores.length, 1);
    assert.equal(errores[0].regla, 'horarioDentroDelGeneral');
    assert.equal(errores[0].ruta, 'empleados[1].horario[0]');
    assert.match(errores[0].mensaje, /sábado de 09:00 a 18:00/);
  });

  test('horarioDentroDelGeneral: el negocio no abre ese día', () => {
    const m = base();
    m.empleados[1].horario[0] = { dia: 'dom', inicio: '09:00', fin: '12:00' };
    const [e] = r.horarioDentroDelGeneral(m);
    assert.match(e.mensaje, /el negocio no abre el domingo/);
  });

  test('horarioDentroDelGeneral: un bloque que cabe en el general es válido', () => {
    const m = base();
    m.empleados[1].horario[0] = { dia: 'sab', inicio: '10:00', fin: '12:00' };
    assert.deepEqual(r.horarioDentroDelGeneral(m), []);
  });

  test('intervaloValido (alcanzable solo llamándola directo: el esquema ya lo rechaza)', () => {
    const m = base();
    assert.deepEqual(r.intervaloValido(m), []);
    m.reglas.intervaloMin = 20;
    const [e] = r.intervaloValido(m);
    assert.equal(e.regla, 'intervaloValido');
    assert.equal(e.ruta, 'reglas.intervaloMin');
  });

  test('adelantoValido (alcanzable solo llamándola directo: el esquema ya lo rechaza)', () => {
    const m = base();
    assert.deepEqual(r.adelantoValido(m), []);
    for (const dias of [0, 91]) {
      m.reglas.diasMaxAdelanto = dias;
      const [e] = r.adelantoValido(m);
      assert.equal(e.regla, 'adelantoValido');
      assert.equal(e.ruta, 'reglas.diasMaxAdelanto');
    }
  });

  test('varios errores semánticos se reportan juntos', () => {
    const m = base();
    m.servicios[0].duracionMin = 20;
    m.empleados[0].servicios = ['corte', 'barba'];
    m.empleados[1].servicios = ['tinte'];
    assert.deepEqual(reglas(m).sort(), [
      'duracionValida',
      'servicioConEmpleado',
      'serviciosExisten',
    ]);
  });
});

describe('compatibilidad con el navegador', () => {
  for (const archivo of ['validarModelo.js', 'restricciones.js']) {
    test(`${archivo} no usa APIs exclusivas de Node`, () => {
      const fuente = readFileSync(new URL(`./${archivo}`, import.meta.url), 'utf8');
      assert.doesNotMatch(fuente, /from 'node:|require\(|\bprocess\b|\bBuffer\b|from 'fs'/);
    });
  }
});
