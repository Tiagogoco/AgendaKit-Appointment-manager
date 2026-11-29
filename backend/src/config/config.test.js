import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { leerOrigenes, problemasDeConfiguracion } from './index.js';

const secretoBueno = 'x'.repeat(48);
const valida = () => ({ DATABASE_URL: 'postgres://h/db', JWT_SECRET: secretoBueno });

describe('leerOrigenes', () => {
  test('separa por comas, recorta espacios e ignora vacíos', () => {
    assert.deepEqual(leerOrigenes(' https://a.com , https://b.com ,, '), [
      'https://a.com',
      'https://b.com',
    ]);
  });

  test('sin valor devuelve una lista vacía', () => {
    assert.deepEqual(leerOrigenes(undefined), []);
    assert.deepEqual(leerOrigenes(''), []);
  });
});

describe('problemasDeConfiguracion (producción)', () => {
  test('una configuración correcta no tiene problemas', () => {
    assert.deepEqual(problemasDeConfiguracion(valida()), []);
  });

  test('con CORS_ORIGINS válido tampoco', () => {
    const env = { ...valida(), CORS_ORIGINS: 'https://agendakit.example, http://localhost:5173' };
    assert.deepEqual(problemasDeConfiguracion(env), []);
  });

  test('falta DATABASE_URL', () => {
    const env = valida();
    delete env.DATABASE_URL;
    const [problema] = problemasDeConfiguracion(env);
    assert.match(problema, /DATABASE_URL/);
  });

  test('falta JWT_SECRET', () => {
    const env = valida();
    delete env.JWT_SECRET;
    assert.match(problemasDeConfiguracion(env)[0], /Falta JWT_SECRET/);
  });

  test('rechaza el secreto de ejemplo y los secretos cortos', () => {
    for (const secreto of ['cambia-esto', 'corto', 'x'.repeat(31)]) {
      const problemas = problemasDeConfiguracion({ ...valida(), JWT_SECRET: secreto });
      assert.equal(problemas.length, 1, secreto);
      assert.match(problemas[0], /demasiado débil/);
    }
  });

  test('acepta un secreto de exactamente 32 caracteres', () => {
    assert.deepEqual(problemasDeConfiguracion({ ...valida(), JWT_SECRET: 'x'.repeat(32) }), []);
  });

  test('rechaza orígenes CORS inválidos, con ruta, barra final o sin protocolo', () => {
    for (const origen of [
      'agendakit.example',
      'https://a.com/',
      'https://a.com/app',
      'ftp://a.com',
      '*',
    ]) {
      const problemas = problemasDeConfiguracion({ ...valida(), CORS_ORIGINS: origen });
      assert.equal(problemas.length, 1, origen);
      assert.match(problemas[0], /CORS_ORIGINS/);
    }
  });

  test('reporta todos los problemas juntos', () => {
    assert.equal(problemasDeConfiguracion({ CORS_ORIGINS: 'mal' }).length, 3);
  });

  test('el mensaje del secreto débil no revela el valor recibido', () => {
    const [problema] = problemasDeConfiguracion({ ...valida(), JWT_SECRET: 'cambia-esto' });
    assert.doesNotMatch(problema, /cambia-esto/);
  });
});
