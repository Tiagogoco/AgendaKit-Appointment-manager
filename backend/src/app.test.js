import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';

process.env.DATABASE_URL ??= 'postgres://localhost:5432/no_se_usa';
process.env.JWT_SECRET ??= 'no-se-usa';
const { crearApp } = await import('./app.js');

let carpeta;

before(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'agendakit-dist-'));
  await mkdir(join(carpeta, 'assets'));
  await writeFile(
    join(carpeta, 'index.html'),
    '<!doctype html><title>AgendaKit</title><div id="root"></div>'
  );
  await writeFile(join(carpeta, 'assets', 'app.abc123.js'), 'console.log("app")');
  await writeFile(join(carpeta, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
});
after(() => rm(carpeta, { recursive: true, force: true }));

describe('cabeceras de seguridad (helmet)', () => {
  test('la API envía cabeceras seguras y no revela Express', async () => {
    const r = await request(crearApp()).get('/api/salud');
    assert.equal(r.status, 200);
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.ok(r.headers['strict-transport-security']);
    assert.ok(r.headers['content-security-policy']);
    assert.equal(r.headers['x-powered-by'], undefined);
  });
});

describe('CORS configurable', () => {
  const pedir = (app, origen) => request(app).get('/api/salud').set('Origin', origen);

  test('sin configuración (desarrollo) permite cualquier origen', async () => {
    const r = await pedir(crearApp(), 'https://cualquiera.example');
    assert.equal(r.headers['access-control-allow-origin'], '*');
  });

  test('con una lista, solo se permiten esos orígenes', async () => {
    const app = crearApp({ corsOrigenes: ['https://agendakit.example'] });
    const permitido = await pedir(app, 'https://agendakit.example');
    const otro = await pedir(app, 'https://otro.example');
    assert.equal(permitido.headers['access-control-allow-origin'], 'https://agendakit.example');
    assert.equal(otro.headers['access-control-allow-origin'], undefined);
    assert.equal(otro.status, 200);
  });

  test('con una lista vacía (producción, mismo origen) no se permite ningún origen', async () => {
    const r = await pedir(crearApp({ corsOrigenes: [] }), 'https://agendakit.example');
    assert.equal(r.headers['access-control-allow-origin'], undefined);
  });

  test('la petición previa (preflight) respeta la lista', async () => {
    const app = crearApp({ corsOrigenes: ['https://agendakit.example'] });
    const r = await request(app)
      .options('/api/panel/modelo')
      .set('Origin', 'https://agendakit.example')
      .set('Access-Control-Request-Method', 'PUT')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    assert.equal(r.headers['access-control-allow-origin'], 'https://agendakit.example');
    assert.match(r.headers['access-control-allow-methods'], /PUT/);
  });
});

describe('frontend servido desde el mismo servicio', () => {
  const crear = () => crearApp({ frontendCompilado: carpeta });

  test('la raíz y las rutas de la aplicación devuelven index.html', async () => {
    for (const ruta of ['/', '/n/barberia-el-filo', '/panel/login', '/panel/editor']) {
      const r = await request(crear()).get(ruta);
      assert.equal(r.status, 200, ruta);
      assert.match(r.headers['content-type'], /text\/html/);
      assert.match(r.text, /<div id="root">/);
      assert.equal(r.headers['cache-control'], 'no-cache');
    }
  });

  test('los archivos de assets se sirven con caché larga', async () => {
    const r = await request(crear()).get('/assets/app.abc123.js');
    assert.equal(r.status, 200);
    assert.match(r.headers['content-type'], /javascript/);
    assert.match(r.headers['cache-control'], /max-age=31536000, immutable/);
  });

  test('otros archivos estáticos se sirven sin caché larga', async () => {
    const r = await request(crear()).get('/favicon.svg');
    assert.equal(r.status, 200);
    assert.equal(r.headers['cache-control'], 'no-cache');
  });

  test('un archivo con extensión que no existe da 404 y no index.html', async () => {
    const r = await request(crear()).get('/assets/no-existe.js');
    assert.equal(r.status, 404);
    assert.doesNotMatch(r.text, /<div id="root">/);
  });

  test('la API sigue respondiendo y una ruta /api inexistente da 404 JSON con formato C6', async () => {
    const salud = await request(crear()).get('/api/salud');
    assert.deepEqual(salud.body, { ok: true });
    const r = await request(crear()).get('/api/no-existe');
    assert.equal(r.status, 404);
    assert.match(r.headers['content-type'], /json/);
    assert.deepEqual(Object.keys(r.body.error), ['codigo', 'mensaje', 'detalles']);
  });

  test('un POST a una ruta de la aplicación no cae en index.html', async () => {
    const r = await request(crear()).post('/n/barberia-el-filo').send({});
    assert.equal(r.status, 404);
  });

  test('sin frontend compilado, la raíz da 404 JSON (solo API)', async () => {
    const r = await request(crearApp()).get('/');
    assert.equal(r.status, 404);
    assert.equal(r.body.error.codigo, 'NO_ENCONTRADO');
  });
});
