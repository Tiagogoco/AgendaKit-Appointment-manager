import { test, describe, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { prepararEntorno } from '../ayudas/entorno.js';

let entorno;

before(async () => {
  entorno = await prepararEntorno();
});
beforeEach(() => entorno.reiniciar());
after(() => entorno.cerrar());

describe('RF-05: iniciar sesión como dueño', () => {
  test('credenciales correctas devuelven token y negocio (C5)', async () => {
    const r = await request(entorno.app)
      .post('/api/auth/login')
      .send({ email: 'dueno@elfilo.mx', password: 'demo1234' });
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.body), ['token', 'negocio']);
    assert.deepEqual(r.body.negocio, { slug: 'barberia-el-filo', nombre: 'Barbería El Filo' });
  });

  test('el token expira en 8 horas y solo lleva el id del usuario', async () => {
    const token = await entorno.iniciarSesion('dueno@consultorio.mx');
    const { sub, iat, exp, ...resto } = jwt.decode(token);
    assert.equal(exp - iat, 8 * 3600);
    assert.deepEqual(resto, {});
    assert.ok(sub);
  });

  test('cada dueño recibe el negocio que le corresponde', async () => {
    const r = await request(entorno.app)
      .post('/api/auth/login')
      .send({ email: 'dueno@consultorio.mx', password: 'demo1234' });
    assert.equal(r.body.negocio.slug, 'consultorio-sonrisa');
  });

  test('contraseña incorrecta y correo inexistente: 401 CREDENCIALES_INVALIDAS con el mismo mensaje', async () => {
    const mala = await request(entorno.app)
      .post('/api/auth/login')
      .send({ email: 'dueno@elfilo.mx', password: 'mala' });
    const desconocido = await request(entorno.app)
      .post('/api/auth/login')
      .send({ email: 'nadie@example.com', password: 'demo1234' });
    for (const r of [mala, desconocido]) {
      assert.equal(r.status, 401);
      assert.equal(r.body.error.codigo, 'CREDENCIALES_INVALIDAS');
    }
    assert.equal(mala.body.error.mensaje, desconocido.body.error.mensaje);
  });

  test('sin correo ni contraseña: 422 DATOS_INVALIDOS con los dos campos', async () => {
    const r = await request(entorno.app).post('/api/auth/login').send({});
    assert.equal(r.status, 422);
    assert.equal(r.body.error.codigo, 'DATOS_INVALIDOS');
    assert.deepEqual(
      r.body.error.detalles.map((d) => d.campo),
      ['email', 'password']
    );
  });

  test('ninguna respuesta de login expone el hash de la contraseña', async () => {
    const r = await request(entorno.app)
      .post('/api/auth/login')
      .send({ email: 'dueno@elfilo.mx', password: 'demo1234' });
    assert.doesNotMatch(JSON.stringify(r.body), /\$2[aby]\$/);
  });
});

describe('las rutas del panel exigen sesión (C6: NO_AUTORIZADO)', () => {
  const rutas = [
    ['get', '/api/panel/citas?desde=2026-12-01&hasta=2026-12-07'],
    ['patch', '/api/panel/citas/1'],
    ['get', '/api/panel/modelo'],
    ['put', '/api/panel/modelo'],
  ];

  for (const [metodo, ruta] of rutas) {
    test(`${metodo.toUpperCase()} ${ruta.split('?')[0]} sin token: 401`, async () => {
      const r = await request(entorno.app)[metodo](ruta);
      assert.equal(r.status, 401);
      assert.equal(r.body.error.codigo, 'NO_AUTORIZADO');
    });
  }

  test('un token alterado, firmado con otro secreto o vencido: 401', async () => {
    const bueno = await entorno.iniciarSesion('dueno@elfilo.mx');
    const ajeno = jwt.sign({ sub: '1' }, 'otro-secreto');
    const vencido = jwt.sign({ sub: '1' }, process.env.JWT_SECRET, { expiresIn: -5 });
    for (const token of [`${bueno}x`, ajeno, vencido, 'basura']) {
      const r = await request(entorno.app)
        .get('/api/panel/modelo')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(r.status, 401, token.slice(0, 12));
      assert.equal(r.body.error.codigo, 'NO_AUTORIZADO');
    }
  });

  test('un token válido deja pasar', async () => {
    const token = await entorno.iniciarSesion('dueno@elfilo.mx');
    const r = await request(entorno.app)
      .get('/api/panel/modelo')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(r.status, 200);
  });

  test('las rutas públicas no piden sesión', async () => {
    const r = await request(entorno.app).get('/api/n/barberia-el-filo/modelo');
    assert.equal(r.status, 200);
  });
});
