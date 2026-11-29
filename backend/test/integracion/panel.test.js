import { test, describe, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { citaNueva, prepararEntorno } from '../ayudas/entorno.js';

let entorno;
let tokenBarberia;
let tokenConsultorio;

before(async () => {
  entorno = await prepararEntorno();
});
beforeEach(async () => {
  await entorno.reiniciar();
  tokenBarberia = await entorno.iniciarSesion('dueno@elfilo.mx');
  tokenConsultorio = await entorno.iniciarSesion('dueno@consultorio.mx');
});
after(() => entorno.cerrar());

const SABADO = '2026-12-05';
const BARBERIA = '/api/n/barberia-el-filo';

const como = (token) => ({
  get: (ruta) => request(entorno.app).get(ruta).set('Authorization', `Bearer ${token}`),
  patch: (ruta) => request(entorno.app).patch(ruta).set('Authorization', `Bearer ${token}`),
  put: (ruta) => request(entorno.app).put(ruta).set('Authorization', `Bearer ${token}`),
});

async function crearCita(hora, nombre = 'Cliente', sobrescribir = {}) {
  const r = await request(entorno.app)
    .post(`${BARBERIA}/citas`)
    .send(
      citaNueva({
        inicio: `${SABADO}T${hora}:00-06:00`,
        cliente: { nombre, telefono: '2221112233' },
        ...sobrescribir,
      })
    );
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body;
}

const semana = '?desde=2026-12-01&hasta=2026-12-07';

describe('RF-06: ver las citas por día y por semana', () => {
  test('lista las citas del rango, ordenadas, con la forma de C5', async () => {
    await crearCita('12:00', 'Tercera');
    await crearCita('10:00', 'Primera');
    await crearCita('11:00', 'Segunda');
    const r = await como(tokenBarberia).get(`/api/panel/citas${semana}`);
    assert.equal(r.status, 200);
    assert.deepEqual(
      r.body.citas.map((c) => c.cliente.nombre),
      ['Primera', 'Segunda', 'Tercera']
    );
    assert.deepEqual(Object.keys(r.body.citas[0]), [
      'id',
      'estado',
      'inicio',
      'fin',
      'servicio',
      'empleado',
      'cliente',
    ]);
    assert.deepEqual(r.body.citas[0].cliente, {
      nombre: 'Primera',
      telefono: '2221112233',
      email: null,
    });
  });

  test('el rango por día solo trae las citas de ese día', async () => {
    await crearCita('10:00');
    const dia = await como(tokenBarberia).get(`/api/panel/citas?desde=${SABADO}&hasta=${SABADO}`);
    const otro = await como(tokenBarberia).get(
      '/api/panel/citas?desde=2026-12-06&hasta=2026-12-06'
    );
    assert.equal(dia.body.citas.length, 1);
    assert.equal(otro.body.citas.length, 0);
  });

  test('un dueño no ve las citas de otro negocio', async () => {
    await crearCita('10:00');
    const r = await como(tokenConsultorio).get(`/api/panel/citas${semana}`);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { citas: [] });
  });

  test('sin fechas o con el rango invertido: 422 PARAMETROS_INVALIDOS', async () => {
    for (const consulta of ['', '?desde=2026-12-01', '?desde=2026-12-09&hasta=2026-12-01']) {
      const r = await como(tokenBarberia).get(`/api/panel/citas${consulta}`);
      assert.equal(r.status, 422, consulta);
      assert.equal(r.body.error.codigo, 'PARAMETROS_INVALIDOS');
    }
  });
});

describe('RF-07: cambiar el estado de una cita (PROYECTO.md §8.1)', () => {
  test('pendiente → confirmada → completada devuelve la cita actualizada', async () => {
    const cita = await crearCita('10:00');
    const confirmada = await como(tokenBarberia)
      .patch(`/api/panel/citas/${cita.id}`)
      .send({ estado: 'confirmada' });
    assert.equal(confirmada.status, 200);
    assert.equal(confirmada.body.estado, 'confirmada');
    assert.equal(confirmada.body.id, cita.id);
    const completada = await como(tokenBarberia)
      .patch(`/api/panel/citas/${cita.id}`)
      .send({ estado: 'completada' });
    assert.equal(completada.status, 200);
    assert.equal(completada.body.estado, 'completada');
  });

  test('las transiciones no permitidas dan 409 TRANSICION_INVALIDA y la cita no cambia', async () => {
    const cita = await crearCita('10:00');
    const cancelada = await como(tokenBarberia)
      .patch(`/api/panel/citas/${cita.id}`)
      .send({ estado: 'cancelada' });
    assert.equal(cancelada.status, 200);
    for (const estado of ['confirmada', 'completada', 'pendiente', 'cancelada']) {
      const r = await como(tokenBarberia).patch(`/api/panel/citas/${cita.id}`).send({ estado });
      assert.equal(r.status, 409, estado);
      assert.equal(r.body.error.codigo, 'TRANSICION_INVALIDA');
    }
    const { rows } = await entorno.pool.query('SELECT estado FROM citas WHERE id = $1', [cita.id]);
    assert.equal(rows[0].estado, 'cancelada');
  });

  test('pendiente → completada no está permitida', async () => {
    const cita = await crearCita('10:00');
    const r = await como(tokenBarberia)
      .patch(`/api/panel/citas/${cita.id}`)
      .send({ estado: 'completada' });
    assert.equal(r.status, 409);
  });

  test('un estado desconocido da 422 y una cita inexistente o un id raro dan 404', async () => {
    const cita = await crearCita('10:00');
    const raro = await como(tokenBarberia)
      .patch(`/api/panel/citas/${cita.id}`)
      .send({ estado: 'archivada' });
    assert.equal(raro.status, 422);
    assert.equal(raro.body.error.codigo, 'DATOS_INVALIDOS');
    for (const id of ['99999', 'abc', '99999999999999']) {
      const r = await como(tokenBarberia)
        .patch(`/api/panel/citas/${id}`)
        .send({ estado: 'confirmada' });
      assert.equal(r.status, 404, id);
      assert.equal(r.body.error.codigo, 'CITA_NO_ENCONTRADA');
    }
  });

  test('un dueño no puede modificar citas de otro negocio: 404 y la cita no cambia', async () => {
    const cita = await crearCita('10:00');
    const r = await como(tokenConsultorio)
      .patch(`/api/panel/citas/${cita.id}`)
      .send({ estado: 'confirmada' });
    assert.equal(r.status, 404);
    assert.equal(r.body.error.codigo, 'CITA_NO_ENCONTRADA');
    const { rows } = await entorno.pool.query('SELECT estado FROM citas WHERE id = $1', [cita.id]);
    assert.equal(rows[0].estado, 'pendiente');
  });

  test('cancelar una cita libera el horario para otro cliente (RD-03)', async () => {
    const cita = await crearCita('10:00');
    const ocupado = await request(entorno.app).post(`${BARBERIA}/citas`).send(citaNueva());
    assert.equal(ocupado.status, 409);
    await como(tokenBarberia).patch(`/api/panel/citas/${cita.id}`).send({ estado: 'cancelada' });
    const libre = await request(entorno.app).post(`${BARBERIA}/citas`).send(citaNueva());
    assert.equal(libre.status, 201);
  });

  test('dos cambios simultáneos sobre la misma cita: uno 200 y otro 409', async () => {
    const cita = await crearCita('10:00');
    await como(tokenBarberia).patch(`/api/panel/citas/${cita.id}`).send({ estado: 'confirmada' });
    const [a, b] = await Promise.all([
      como(tokenBarberia).patch(`/api/panel/citas/${cita.id}`).send({ estado: 'completada' }),
      como(tokenBarberia).patch(`/api/panel/citas/${cita.id}`).send({ estado: 'cancelada' }),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  });
});

describe('RF-08 / RF-09: editar y publicar el modelo', () => {
  async function modeloActual(token = tokenBarberia) {
    const r = await como(token).get('/api/panel/modelo');
    assert.equal(r.status, 200);
    return r.body;
  }

  test('GET devuelve { modelo, version, actualizadoEn }', async () => {
    const r = await modeloActual();
    assert.deepEqual(Object.keys(r), ['modelo', 'version', 'actualizadoEn']);
    assert.equal(r.version, 1);
    assert.deepEqual(r.modelo, entorno.modelos.barberia);
    assert.match(r.actualizadoEn, /-06:00$/);
  });

  test('PV-03: desactivar "elegir empleado" y publicar cambia el modelo público sin tocar código', async () => {
    const { modelo, version } = await modeloActual();
    modelo.reglas.permitirElegirEmpleado = false;
    modelo.presentacion.colorPrimario = '#0F766E';
    const r = await como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { version: 2 });
    const publico = await request(entorno.app).get(`${BARBERIA}/modelo`);
    assert.equal(publico.body.reglas.permitirElegirEmpleado, false);
    assert.equal(publico.body.presentacion.colorPrimario, '#0F766E');
    assert.equal((await modeloActual()).version, 2);
  });

  test('PV-07: duracionMin 20 da 422 MODELO_INVALIDO con la regla duracionValida, su ruta y un mensaje claro', async () => {
    const { modelo, version } = await modeloActual();
    modelo.servicios[0].duracionMin = 20;
    const r = await como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version });
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'MODELO_INVALIDO');
    assert.deepEqual(r.body.error.detalles, [
      {
        ruta: 'servicios[0].duracionMin',
        regla: 'duracionValida',
        mensaje:
          'La duración de "Corte clásico" debe ser múltiplo de 15 minutos (por ejemplo 15, 30 o 45).',
      },
    ]);
    const { rows } = await entorno.pool.query(
      "SELECT version, modelo->'servicios'->0->>'duracionMin' AS duracion FROM negocios WHERE slug = 'barberia-el-filo'"
    );
    assert.deepEqual(rows[0], { version: 1, duracion: '30' });
  });

  test('un error de esquema y una restricción semántica llegan juntos con su regla', async () => {
    const { modelo, version } = await modeloActual();
    modelo.negocio.tipo = 'pizzeria';
    const r = await como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version });
    assert.equal(r.body.error.detalles[0].regla, 'schema');
    assert.equal(r.body.error.detalles[0].ruta, 'negocio.tipo');
  });

  test('una versión vieja da 409 VERSION_DESACTUALIZADA y no pisa el modelo', async () => {
    const { modelo, version } = await modeloActual();
    modelo.presentacion.colorPrimario = '#111111';
    assert.equal(
      (await como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version })).status,
      200
    );
    modelo.presentacion.colorPrimario = '#222222';
    const r = await como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.codigo, 'VERSION_DESACTUALIZADA');
    const publico = await request(entorno.app).get(`${BARBERIA}/modelo`);
    assert.equal(publico.body.presentacion.colorPrimario, '#111111');
  });

  test('tres publicaciones simultáneas con la misma versión: solo una gana', async () => {
    const { modelo, version } = await modeloActual();
    modelo.presentacion.colorPrimario = '#333333';
    const respuestas = await Promise.all(
      [1, 2, 3].map(() => como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version }))
    );
    assert.equal(respuestas.filter((r) => r.status === 200).length, 1);
    assert.equal(respuestas.filter((r) => r.status === 409).length, 2);
    assert.equal((await modeloActual()).version, version + 1);
  });

  test('cambiar negocio.id da 422 y la dirección pública no cambia', async () => {
    const { modelo, version } = await modeloActual();
    modelo.negocio.id = 'otra-barberia';
    const r = await como(tokenBarberia).put('/api/panel/modelo').send({ modelo, version });
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'MODELO_INVALIDO');
    assert.equal(r.body.error.detalles[0].regla, 'idInmutable');
    assert.equal((await request(entorno.app).get(`${BARBERIA}/modelo`)).status, 200);
  });

  test('sin versión: 422 DATOS_INVALIDOS', async () => {
    const { modelo } = await modeloActual();
    const r = await como(tokenBarberia).put('/api/panel/modelo').send({ modelo });
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'DATOS_INVALIDOS');
  });

  test('cada dueño publica solo su modelo: el del consultorio no toca el de la barbería', async () => {
    const { modelo, version } = await modeloActual(tokenConsultorio);
    modelo.presentacion.mensajeBienvenida = 'Hola desde el consultorio';
    assert.equal(
      (await como(tokenConsultorio).put('/api/panel/modelo').send({ modelo, version })).status,
      200
    );
    const barberia = await request(entorno.app).get(`${BARBERIA}/modelo`);
    assert.deepEqual(barberia.body, entorno.modelos.barberia);
  });
});
