import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { esTokenExpirado, firmarToken, verificarToken } from './tokens.js';

const SECRETO = 'secreto-de-prueba';

describe('tokens JWT', () => {
  test('firmar y verificar devuelve el id del usuario', () => {
    const token = firmarToken(7, SECRETO);
    assert.deepEqual(verificarToken(token, SECRETO), { usuarioId: 7 });
  });

  test('el token expira en 8 horas', () => {
    const { iat, exp } = jwt.decode(firmarToken(1, SECRETO));
    assert.equal(exp - iat, 8 * 60 * 60);
  });

  test('usa HS256 y no guarda datos personales, solo el id en sub', () => {
    const decodificado = jwt.decode(firmarToken(1, SECRETO), { complete: true });
    assert.equal(decodificado.header.alg, 'HS256');
    assert.deepEqual(Object.keys(decodificado.payload).sort(), ['exp', 'iat', 'sub']);
  });

  test('un token firmado con otro secreto se rechaza', () => {
    const token = firmarToken(1, 'otro-secreto');
    assert.throws(() => verificarToken(token, SECRETO), { name: 'JsonWebTokenError' });
  });

  test('un token alterado se rechaza', () => {
    const [encabezado, , firma] = firmarToken(1, SECRETO).split('.');
    const otroCuerpo = Buffer.from(JSON.stringify({ sub: '2', iat: 1, exp: 9999999999 })).toString(
      'base64url'
    );
    assert.throws(() => verificarToken(`${encabezado}.${otroCuerpo}.${firma}`, SECRETO));
  });

  test('un token sin firma (alg none) se rechaza', () => {
    const codificar = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const sinFirma = `${codificar({ alg: 'none', typ: 'JWT' })}.${codificar({ sub: '1' })}.`;
    assert.throws(() => verificarToken(sinFirma, SECRETO));
  });

  test('un token firmado con otro algoritmo se rechaza', () => {
    const token = jwt.sign({ sub: '1' }, SECRETO, { algorithm: 'HS512' });
    assert.throws(() => verificarToken(token, SECRETO), { name: 'JsonWebTokenError' });
  });

  test('un token vencido se rechaza y se reconoce como expirado', () => {
    const vencido = firmarToken(1, SECRETO, -10);
    assert.throws(
      () => verificarToken(vencido, SECRETO),
      (error) => esTokenExpirado(error)
    );
  });

  test('basura que no es un token se rechaza', () => {
    for (const texto of ['', 'abc', 'a.b.c']) {
      assert.throws(() => verificarToken(texto, SECRETO));
    }
  });
});
