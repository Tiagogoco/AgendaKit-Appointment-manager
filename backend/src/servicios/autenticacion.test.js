import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

process.env.DATABASE_URL ??= 'postgres://localhost:5432/no_se_usa';
process.env.JWT_SECRET ??= 'no-se-usa';
const { crearAutenticacion, validarCredenciales } = await import('./autenticacion.js');

const SECRETO = 'secreto-de-prueba';
const HASH = bcrypt.hashSync('demo1234', 4);

const usuarios = [{ id: 3, email: 'dueno@elfilo.mx', password_hash: HASH }];
const negocios = new Map([
  [
    3,
    {
      id: 10,
      slug: 'barberia-el-filo',
      version: 1,
      modelo: { negocio: { nombre: 'Barbería El Filo' } },
    },
  ],
]);

function crear() {
  return crearAutenticacion({
    buscarUsuarioPorEmail: async (email) =>
      usuarios.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null,
    buscarNegocioPorUsuario: async (id) => negocios.get(id) ?? null,
    obtenerSecreto: () => SECRETO,
  });
}

const rechazo = (codigo, estado) => (e) => {
  assert.equal(e.name, 'ErrorApi');
  assert.equal(e.codigo, codigo);
  assert.equal(e.estado, estado);
  return true;
};

describe('validarCredenciales', () => {
  test('acepta correo y contraseña de texto', () => {
    const { datos, errores } = validarCredenciales({ email: ' dueno@elfilo.mx ', password: 'x' });
    assert.deepEqual(errores, []);
    assert.deepEqual(datos, { email: 'dueno@elfilo.mx', password: 'x' });
  });

  test('reporta los dos campos faltantes juntos', () => {
    for (const cuerpo of [{}, null, undefined, 'texto', [], { email: 1, password: 2 }]) {
      assert.deepEqual(
        validarCredenciales(cuerpo).errores.map((e) => e.campo),
        ['email', 'password']
      );
    }
  });

  test('rechaza valores demasiado largos', () => {
    const { errores } = validarCredenciales({ email: 'a'.repeat(121), password: 'p'.repeat(129) });
    assert.equal(errores.length, 2);
  });
});

describe('iniciarSesion', () => {
  test('credenciales correctas: token de 8 h y datos del negocio', async () => {
    const r = await crear().iniciarSesion({ email: 'dueno@elfilo.mx', password: 'demo1234' });
    assert.deepEqual(Object.keys(r), ['token', 'negocio']);
    assert.deepEqual(r.negocio, { slug: 'barberia-el-filo', nombre: 'Barbería El Filo' });
    const { sub, iat, exp } = jwt.verify(r.token, SECRETO);
    assert.equal(sub, '3');
    assert.equal(exp - iat, 28800);
  });

  test('el correo no distingue mayúsculas', async () => {
    const r = await crear().iniciarSesion({ email: 'DUENO@ElFilo.mx', password: 'demo1234' });
    assert.ok(r.token);
  });

  test('contraseña incorrecta: 401 CREDENCIALES_INVALIDAS', async () => {
    await assert.rejects(
      crear().iniciarSesion({ email: 'dueno@elfilo.mx', password: 'otra' }),
      rechazo('CREDENCIALES_INVALIDAS', 401)
    );
  });

  test('correo inexistente: el mismo error y el mismo mensaje que con contraseña incorrecta', async () => {
    const auth = crear();
    const errores = [];
    for (const email of ['dueno@elfilo.mx', 'nadie@example.com']) {
      try {
        await auth.iniciarSesion({ email, password: 'incorrecta' });
      } catch (e) {
        errores.push(e);
      }
    }
    assert.equal(errores.length, 2);
    assert.equal(errores[0].codigo, errores[1].codigo);
    assert.equal(errores[0].message, errores[1].message);
  });

  test('sin correo o contraseña: 422 DATOS_INVALIDOS con el detalle', async () => {
    await assert.rejects(crear().iniciarSesion({}), (e) => {
      rechazo('DATOS_INVALIDOS', 422)(e);
      assert.deepEqual(
        e.detalles.map((d) => d.campo),
        ['email', 'password']
      );
      return true;
    });
  });

  test('usuario sin negocio: 401 NO_AUTORIZADO', async () => {
    usuarios.push({ id: 99, email: 'sin@negocio.mx', password_hash: HASH });
    await assert.rejects(
      crear().iniciarSesion({ email: 'sin@negocio.mx', password: 'demo1234' }),
      rechazo('NO_AUTORIZADO', 401)
    );
  });

  test('la respuesta no incluye el hash de la contraseña', async () => {
    const r = await crear().iniciarSesion({ email: 'dueno@elfilo.mx', password: 'demo1234' });
    assert.doesNotMatch(JSON.stringify(r), /\$2[aby]\$/);
  });
});

describe('negocioDelToken', () => {
  test('un token válido devuelve el negocio del usuario', async () => {
    const auth = crear();
    const { token } = await auth.iniciarSesion({ email: 'dueno@elfilo.mx', password: 'demo1234' });
    const r = await auth.negocioDelToken(token);
    assert.equal(r.usuarioId, 3);
    assert.equal(r.negocio.slug, 'barberia-el-filo');
  });

  test('un token alterado, ajeno o vencido da 401 NO_AUTORIZADO', async () => {
    const auth = crear();
    const ajeno = jwt.sign({ sub: '3' }, 'otro-secreto');
    const vencido = jwt.sign({ sub: '3' }, SECRETO, { expiresIn: -5 });
    for (const token of [ajeno, vencido, 'basura']) {
      await assert.rejects(auth.negocioDelToken(token), rechazo('NO_AUTORIZADO', 401));
    }
  });

  test('el token vencido tiene su propio mensaje', async () => {
    const vencido = jwt.sign({ sub: '3' }, SECRETO, { expiresIn: -5 });
    await assert.rejects(crear().negocioDelToken(vencido), /expiró/);
  });

  test('un token de un usuario sin negocio da 401', async () => {
    const token = jwt.sign({ sub: '12345' }, SECRETO, { expiresIn: '1h' });
    await assert.rejects(crear().negocioDelToken(token), rechazo('NO_AUTORIZADO', 401));
  });
});
