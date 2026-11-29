import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ??= 'postgres://localhost:5432/no_se_usa';
process.env.JWT_SECRET ??= 'no-se-usa';
const { crearAutenticar } = await import('./auth.js');
const { ErrorApi } = await import('./errores.js');

const negocio = { id: 10, slug: 'barberia-el-filo' };

function ejecutar(encabezado, servicio) {
  const req = { get: (nombre) => (nombre === 'Authorization' ? encabezado : undefined) };
  return new Promise((resolver) => {
    crearAutenticar(servicio)(req, {}, (error) => resolver({ req, error }));
  });
}

const servicioOk = {
  negocioDelToken: async (token) =>
    token === 'bueno'
      ? { usuarioId: 3, negocio }
      : Promise.reject(new ErrorApi(401, 'NO_AUTORIZADO', 'Tu sesión no es válida.')),
};

describe('middleware autenticar', () => {
  test('un token válido deja pasar y carga req.negocio y req.usuarioId', async () => {
    const { req, error } = await ejecutar('Bearer bueno', servicioOk);
    assert.equal(error, undefined);
    assert.equal(req.usuarioId, 3);
    assert.deepEqual(req.negocio, negocio);
  });

  test('el esquema Bearer no distingue mayúsculas', async () => {
    const { error } = await ejecutar('bearer bueno', servicioOk);
    assert.equal(error, undefined);
  });

  test('sin encabezado: 401 NO_AUTORIZADO', async () => {
    const { req, error } = await ejecutar(undefined, servicioOk);
    assert.equal(error.estado, 401);
    assert.equal(error.codigo, 'NO_AUTORIZADO');
    assert.equal(req.negocio, undefined);
  });

  test('encabezado mal formado: 401 NO_AUTORIZADO', async () => {
    for (const encabezado of ['', 'Bearer', 'Bearer ', 'Basic abc', 'bueno', 'Bearer a b']) {
      const { error } = await ejecutar(encabezado, servicioOk);
      assert.equal(error?.codigo, 'NO_AUTORIZADO', encabezado);
      assert.equal(error.estado, 401);
    }
  });

  test('token inválido: 401 NO_AUTORIZADO y no se carga el negocio', async () => {
    const { req, error } = await ejecutar('Bearer malo', servicioOk);
    assert.equal(error.codigo, 'NO_AUTORIZADO');
    assert.equal(req.negocio, undefined);
  });

  test('un fallo inesperado del servicio se pasa al manejador de errores', async () => {
    const servicio = { negocioDelToken: async () => Promise.reject(new Error('BD caída')) };
    const { error } = await ejecutar('Bearer x', servicio);
    assert.equal(error.message, 'BD caída');
  });
});
