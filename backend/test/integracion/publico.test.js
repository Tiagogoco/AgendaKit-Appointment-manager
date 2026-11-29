import { test, describe, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { citaNueva, horasDe, prepararEntorno } from '../ayudas/entorno.js';

let entorno;

before(async () => {
  entorno = await prepararEntorno();
});
beforeEach(() => entorno.reiniciar());
after(() => entorno.cerrar());

const BARBERIA = '/api/n/barberia-el-filo';
const CONSULTORIO = '/api/n/consultorio-sonrisa';
const SABADO = '2026-12-05';
const LUNES = '2026-12-07';

const disponibilidad = (ruta, consulta) =>
  request(entorno.app).get(`${ruta}/disponibilidad`).query(consulta);
const reservar = (ruta, cuerpo) => request(entorno.app).post(`${ruta}/citas`).send(cuerpo);

describe('PV-01 / RF-01: consultar los servicios con duración y precio', () => {
  test('PV-01: el modelo de la barbería trae los 3 servicios con duración y precio', async () => {
    const r = await request(entorno.app).get(`${BARBERIA}/modelo`);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, entorno.modelos.barberia);
    assert.deepEqual(
      r.body.servicios.map((s) => [s.nombre, s.duracionMin, s.precio]),
      [
        ['Corte clásico', 30, 150],
        ['Arreglo de barba', 15, 80],
        ['Corte + barba', 45, 210],
      ]
    );
  });

  test('un negocio inexistente: 404 NEGOCIO_NO_ENCONTRADO', async () => {
    const r = await request(entorno.app).get('/api/n/no-existe/modelo');
    assert.equal(r.status, 404);
    assert.equal(r.body.error.codigo, 'NEGOCIO_NO_ENCONTRADO');
  });
});

describe('PV-02 / RF-02: empleados que ofrecen el servicio elegido', () => {
  test('PV-02: con "Corte + barba" solo aparece Luis (Ana no lo ofrece)', async () => {
    const modelo = (await request(entorno.app).get(`${BARBERIA}/modelo`)).body;
    const ofrecen = modelo.empleados
      .filter((e) => e.servicios.includes('completo'))
      .map((e) => e.id);
    assert.deepEqual(ofrecen, ['luis']);

    const r = await disponibilidad(BARBERIA, { servicio: 'completo', fecha: SABADO });
    assert.equal(r.status, 200);
    assert.ok(r.body.horarios.length > 0);
    assert.ok(r.body.horarios.every((h) => h.empleados.length === 1 && h.empleados[0] === 'luis'));
  });

  test('pedir "Corte + barba" con Ana: 422 PARAMETROS_INVALIDOS', async () => {
    const r = await disponibilidad(BARBERIA, {
      servicio: 'completo',
      empleado: 'ana',
      fecha: SABADO,
    });
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'PARAMETROS_INVALIDOS');
  });

  test('reservar "Corte + barba" con Ana: 422 DATOS_INVALIDOS en empleadoId', async () => {
    const r = await reservar(
      BARBERIA,
      citaNueva({ servicioId: 'completo', empleadoId: 'ana', inicio: `${SABADO}T11:00:00-06:00` })
    );
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'DATOS_INVALIDOS');
    assert.equal(r.body.error.detalles[0].campo, 'empleadoId');
  });
});

describe('PV-04 / RF-03: solo los horarios realmente disponibles', () => {
  test('PV-04: Ana el sábado con un servicio de 30 min: de 09:00 a 13:30', async () => {
    const r = await disponibilidad(BARBERIA, { servicio: 'corte', empleado: 'ana', fecha: SABADO });
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.body), ['fecha', 'servicio', 'horarios']);
    const horas = horasDe(r.body.horarios);
    assert.equal(horas[0], '09:00');
    assert.equal(horas.at(-1), '13:30');
    assert.equal(horas.length, 19);
    assert.match(r.body.horarios[0].inicio, /^2026-12-05T09:00:00-06:00$/);
  });

  test('"cualquiera disponible" une a Luis y Ana', async () => {
    const r = await disponibilidad(BARBERIA, { servicio: 'corte', fecha: SABADO });
    const nueve = r.body.horarios.find((h) => h.inicio.includes('T09:00'));
    const catorce = r.body.horarios.find((h) => h.inicio.includes('T14:00'));
    assert.deepEqual(nueve.empleados, ['luis', 'ana']);
    assert.deepEqual(catorce.empleados, ['luis']);
  });

  test('un día sin horario (lunes) no tiene horarios', async () => {
    const r = await disponibilidad(BARBERIA, { servicio: 'corte', fecha: LUNES });
    assert.deepEqual(r.body.horarios, []);
  });

  test('un horario reservado deja de ofrecerse y uno cancelado vuelve a ofrecerse (RD-03)', async () => {
    const creada = await reservar(BARBERIA, citaNueva());
    assert.equal(creada.status, 201);
    let r = await disponibilidad(BARBERIA, { servicio: 'corte', empleado: 'luis', fecha: SABADO });
    for (const ocupada of ['09:45', '10:00', '10:15'])
      assert.ok(!horasDe(r.body.horarios).includes(ocupada));
    assert.ok(horasDe(r.body.horarios).includes('10:30'));

    await entorno.pool.query("UPDATE citas SET estado = 'cancelada' WHERE id = $1", [
      creada.body.id,
    ]);
    r = await disponibilidad(BARBERIA, { servicio: 'corte', empleado: 'luis', fecha: SABADO });
    assert.ok(horasDe(r.body.horarios).includes('10:00'));
  });

  test('parámetros inválidos: 422 PARAMETROS_INVALIDOS', async () => {
    const casos = [
      { fecha: SABADO },
      { servicio: 'tinte', fecha: SABADO },
      { servicio: 'corte' },
      { servicio: 'corte', fecha: '2027-01-01' },
      { servicio: 'corte', fecha: '2026-11-30' },
      { servicio: 'corte', fecha: '05/12/2026' },
    ];
    for (const consulta of casos) {
      const r = await disponibilidad(BARBERIA, consulta);
      assert.equal(r.status, 422, JSON.stringify(consulta));
      assert.equal(r.body.error.codigo, 'PARAMETROS_INVALIDOS');
    }
  });
});

describe('PV-06 / RD-04: anticipación mínima', () => {
  test('PV-06: con 1 hora de anticipación no se ofrece el horario (mínimo 2 h)', async () => {
    entorno.reloj.ahora = new Date('2026-12-05T09:00:00-06:00');
    const r = await disponibilidad(BARBERIA, {
      servicio: 'corte',
      empleado: 'luis',
      fecha: SABADO,
    });
    const horas = horasDe(r.body.horarios);
    assert.ok(!horas.includes('10:00'));
    assert.equal(horas[0], '11:00');
  });

  test('PV-06: reservar ese horario con 1 hora de anticipación se rechaza; con 2 horas se acepta', async () => {
    entorno.reloj.ahora = new Date('2026-12-05T09:00:00-06:00');
    const rechazada = await reservar(BARBERIA, citaNueva({ inicio: `${SABADO}T10:00:00-06:00` }));
    assert.equal(rechazada.status, 422);
    assert.equal(rechazada.body.error.detalles[0].campo, 'inicio');
    const aceptada = await reservar(BARBERIA, citaNueva({ inicio: `${SABADO}T11:00:00-06:00` }));
    assert.equal(aceptada.status, 201);
  });
});

describe('PV-05 / RF-11 / RD-03: sin citas empalmadas', () => {
  test('PV-05: dos clientes reservan el mismo horario a la vez: uno 201 y el otro 409', async () => {
    const [a, b] = await Promise.all([
      reservar(BARBERIA, citaNueva({ cliente: { nombre: 'Cliente A', telefono: '2221110001' } })),
      reservar(BARBERIA, citaNueva({ cliente: { nombre: 'Cliente B', telefono: '2221110002' } })),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [201, 409]);
    const rechazada = a.status === 409 ? a : b;
    assert.equal(rechazada.body.error.codigo, 'HORARIO_OCUPADO');
    assert.match(rechazada.body.error.mensaje, /tus datos se guardaron/);
  });

  test('PV-05: con 5 peticiones simultáneas solo una se registra', async () => {
    const respuestas = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        reservar(
          BARBERIA,
          citaNueva({ cliente: { nombre: `Cliente ${i}`, telefono: '2221110003' } })
        )
      )
    );
    assert.equal(respuestas.filter((r) => r.status === 201).length, 1);
    assert.equal(respuestas.filter((r) => r.status === 409).length, 4);
    const { rows } = await entorno.pool.query(
      "SELECT count(*)::int AS n FROM citas WHERE estado = 'pendiente'"
    );
    assert.equal(rows[0].n, 1);
  });

  test('PV-05: con "cualquiera disponible" y 2 empleados libres, 3 peticiones dan 2 citas con empleados distintos', async () => {
    const cuerpo = (n) =>
      citaNueva({
        empleadoId: null,
        inicio: `${SABADO}T10:00:00-06:00`,
        cliente: { nombre: `Cliente ${n}`, telefono: '2221110004' },
      });
    const respuestas = await Promise.all([1, 2, 3].map((n) => reservar(BARBERIA, cuerpo(n))));
    const creadas = respuestas.filter((r) => r.status === 201);
    assert.equal(creadas.length, 2);
    assert.equal(respuestas.filter((r) => r.status === 409).length, 1);
    assert.deepEqual(creadas.map((r) => r.body.empleado.id).sort(), ['ana', 'luis']);
  });

  test('una cita que solo se empalma parcialmente también da 409', async () => {
    assert.equal((await reservar(BARBERIA, citaNueva())).status, 201);
    const r = await reservar(BARBERIA, citaNueva({ inicio: `${SABADO}T10:15:00-06:00` }));
    assert.equal(r.status, 409);
    const contigua = await reservar(BARBERIA, citaNueva({ inicio: `${SABADO}T10:30:00-06:00` }));
    assert.equal(contigua.status, 201);
  });

  test('la base de datos rechaza citas activas empalmadas aunque la API no se use (EXCLUDE)', async () => {
    const insertar = (estado) =>
      entorno.pool.query(
        `INSERT INTO citas (negocio_id, servicio_id, servicio_nombre, empleado_id, inicio, fin,
           cliente_nombre, cliente_telefono, estado)
         VALUES (1, 'corte', 'Corte clásico', 'luis', '2026-12-05T10:00:00-06:00',
           '2026-12-05T10:30:00-06:00', 'X', '2221112233', $1)`,
        [estado]
      );
    await insertar('confirmada');
    await assert.rejects(insertar('pendiente'), { code: '23P01' });
    await insertar('cancelada');
    await insertar('completada');
  });
});

describe('RF-04 / RD-01 / RD-06: registrar una cita', () => {
  test('201 con la forma de C5, fin = inicio + duración y servicio_nombre guardado', async () => {
    const r = await reservar(
      BARBERIA,
      citaNueva({ servicioId: 'completo', inicio: `${SABADO}T11:00:00-06:00` })
    );
    assert.equal(r.status, 201);
    assert.deepEqual(Object.keys(r.body), [
      'id',
      'estado',
      'inicio',
      'fin',
      'servicio',
      'empleado',
    ]);
    assert.equal(r.body.estado, 'pendiente');
    assert.equal(r.body.inicio, '2026-12-05T11:00:00-06:00');
    assert.equal(r.body.fin, '2026-12-05T11:45:00-06:00');
    assert.deepEqual(r.body.servicio, { id: 'completo', nombre: 'Corte + barba' });
    assert.deepEqual(r.body.empleado, { id: 'luis', nombre: 'Luis' });
    const { rows } = await entorno.pool.query('SELECT servicio_nombre FROM citas WHERE id = $1', [
      r.body.id,
    ]);
    assert.equal(rows[0].servicio_nombre, 'Corte + barba');
  });

  test('con empleadoId null se asigna el primero libre', async () => {
    const cuerpo = (n) =>
      citaNueva({ empleadoId: null, cliente: { nombre: `C${n}`, telefono: '2221112233' } });
    const primera = await reservar(BARBERIA, cuerpo(1));
    const segunda = await reservar(BARBERIA, cuerpo(2));
    const tercera = await reservar(BARBERIA, cuerpo(3));
    assert.equal(primera.body.empleado.id, 'luis');
    assert.equal(segunda.body.empleado.id, 'ana');
    assert.equal(tercera.status, 409);
  });

  test('datos del cliente inválidos: 422 DATOS_INVALIDOS con un detalle por campo', async () => {
    const r = await reservar(
      BARBERIA,
      citaNueva({ cliente: { nombre: '', telefono: '123', email: 'mal' } })
    );
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'DATOS_INVALIDOS');
    assert.deepEqual(
      r.body.error.detalles.map((d) => d.campo),
      ['cliente.nombre', 'cliente.telefono', 'cliente.email']
    );
    assert.equal(r.body.error.detalles[1].mensaje, 'El teléfono debe tener 10 dígitos.');
  });

  test('un horario que no se ofrece (lunes, el negocio cierra) da 422 y no se guarda nada', async () => {
    const r = await reservar(BARBERIA, citaNueva({ inicio: `${LUNES}T10:00:00-06:00` }));
    assert.equal(r.status, 422);
    assert.equal(r.body.error.detalles[0].campo, 'inicio');
    const { rows } = await entorno.pool.query('SELECT count(*)::int AS n FROM citas');
    assert.equal(rows[0].n, 0);
  });

  test('un negocio inexistente y un JSON roto: 404 y 422', async () => {
    assert.equal((await reservar('/api/n/zzz', citaNueva())).status, 404);
    const roto = await request(entorno.app)
      .post(`${BARBERIA}/citas`)
      .set('Content-Type', 'application/json')
      .send('{"servicioId":');
    assert.equal(roto.status, 422);
    assert.equal(roto.body.error.codigo, 'DATOS_INVALIDOS');
  });
});

describe('PV-10 / RNF-04: la misma app produce otra página con otro modelo', () => {
  test('PV-10: el consultorio devuelve un modelo distinto al de la barbería', async () => {
    const b = (await request(entorno.app).get(`${BARBERIA}/modelo`)).body;
    const c = (await request(entorno.app).get(`${CONSULTORIO}/modelo`)).body;
    assert.deepEqual(c, entorno.modelos.consultorio);
    assert.notEqual(c.negocio.id, b.negocio.id);
    assert.equal(c.negocio.tipo, 'consultorio');
    assert.equal(c.reglas.permitirElegirEmpleado, false);
    assert.equal(c.reglas.intervaloMin, 30);
    assert.notDeepEqual(
      c.servicios.map((s) => s.id),
      b.servicios.map((s) => s.id)
    );
  });

  test('PV-10: la disponibilidad del consultorio sigue sus propias reglas (cada 30 min, horario propio del Dr. Torres)', async () => {
    const limpieza = await disponibilidad(CONSULTORIO, {
      servicio: 'limpieza',
      empleado: 'dra-ramirez',
      fecha: LUNES,
    });
    assert.equal(limpieza.status, 200);
    const horas = horasDe(limpieza.body.horarios);
    assert.deepEqual(horas.slice(0, 3), ['09:00', '09:30', '10:00']);
    assert.equal(horas.at(-1), '17:00');

    const torres = await disponibilidad(CONSULTORIO, {
      servicio: 'consulta',
      empleado: 'dr-torres',
      fecha: LUNES,
    });
    assert.equal(horasDe(torres.body.horarios)[0], '10:00');
    assert.equal(horasDe(torres.body.horarios).at(-1), '15:30');
  });

  test('PV-10: se puede reservar en el consultorio y la cita no aparece en la barbería', async () => {
    const r = await reservar(CONSULTORIO, {
      servicioId: 'consulta',
      empleadoId: null,
      inicio: `${LUNES}T10:00:00-06:00`,
      cliente: { nombre: 'Laura Mendoza', telefono: '2226667788' },
    });
    assert.equal(r.status, 201);
    assert.deepEqual(r.body.empleado, { id: 'dra-ramirez', nombre: 'Dra. Ramírez' });
    const { rows } = await entorno.pool.query(
      'SELECT n.slug FROM citas c JOIN negocios n ON n.id = c.negocio_id'
    );
    assert.deepEqual(rows, [{ slug: 'consultorio-sonrisa' }]);
  });
});
