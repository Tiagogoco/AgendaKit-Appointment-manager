import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import pg from 'pg';
import request from 'supertest';

const aqui = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(aqui, '../../.env') });

const URL_POR_DEFECTO = 'postgres://localhost:5432/agendakit_test';
export const PASSWORD_DEMO = 'demo1234';

function urlDePruebas() {
  const url = process.env.TEST_DATABASE_URL ?? URL_POR_DEFECTO;
  const nombre = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/test/i.test(nombre)) {
    throw new Error(
      `TEST_DATABASE_URL apunta a la base "${nombre}". Las pruebas borran todo el contenido de su base, ` +
        'así que solo aceptan bases cuyo nombre contenga "test" (por ejemplo agendakit_test).'
    );
  }
  return { url, nombre };
}

async function crearBaseSiFalta({ url, nombre }) {
  const administracion = new URL(url);
  administracion.pathname = '/postgres';
  const cliente = new pg.Client({ connectionString: administracion.toString() });
  await cliente.connect();
  try {
    const existe = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [nombre]);
    if (existe.rowCount === 0) await cliente.query(`CREATE DATABASE "${nombre}"`);
  } finally {
    await cliente.end();
  }
}

export async function prepararEntorno() {
  const base = urlDePruebas();
  process.env.DATABASE_URL = base.url;
  process.env.JWT_SECRET ??= 'secreto-solo-para-pruebas';
  try {
    await crearBaseSiFalta(base);
  } catch (error) {
    throw new Error(
      `No se pudo preparar la base de pruebas "${base.nombre}": ${error.message}. ` +
        'Necesitas PostgreSQL en marcha; define TEST_DATABASE_URL si no usa la dirección por defecto.'
    );
  }

  const { crearApp } = await import('../../src/app.js');
  const { pool, cerrarPool } = await import('../../src/db/pool.js');
  const barberia = JSON.parse(
    await readFile(resolve(aqui, '../../../modelado/ejemplos/barberia.json'), 'utf8')
  );
  const consultorio = JSON.parse(
    await readFile(resolve(aqui, '../../../modelado/ejemplos/consultorio.json'), 'utf8')
  );
  const esquema = await readFile(resolve(aqui, '../../src/db/esquema.sql'), 'utf8');
  const hash = await bcrypt.hash(PASSWORD_DEMO, 4);

  await pool.query('DROP SCHEMA public CASCADE');
  await pool.query('CREATE SCHEMA public');
  await pool.query(esquema);

  const reloj = { ahora: new Date('2026-12-01T09:00:00-06:00') };
  const app = crearApp({ reloj: () => reloj.ahora });

  async function reiniciar() {
    reloj.ahora = new Date('2026-12-01T09:00:00-06:00');
    await pool.query('TRUNCATE usuarios RESTART IDENTITY CASCADE');
    const negocios = [
      ['dueno@elfilo.mx', barberia],
      ['dueno@consultorio.mx', consultorio],
    ];
    for (const [email, modelo] of negocios) {
      const usuario = await pool.query(
        'INSERT INTO usuarios (email, password_hash) VALUES ($1, $2) RETURNING id',
        [email, hash]
      );
      await pool.query('INSERT INTO negocios (usuario_id, slug, modelo) VALUES ($1, $2, $3)', [
        usuario.rows[0].id,
        modelo.negocio.id,
        JSON.stringify(modelo),
      ]);
    }
  }

  async function iniciarSesion(email) {
    const r = await request(app).post('/api/auth/login').send({ email, password: PASSWORD_DEMO });
    return r.body.token;
  }

  return {
    app,
    pool,
    reloj,
    modelos: { barberia, consultorio },
    reiniciar,
    iniciarSesion,
    cerrar: cerrarPool,
  };
}

export function citaNueva(sobrescribir = {}) {
  return {
    servicioId: 'corte',
    empleadoId: 'luis',
    inicio: '2026-12-05T10:00:00-06:00',
    cliente: { nombre: 'Mario López', telefono: '2221112233', email: null },
    ...sobrescribir,
  };
}

export const horasDe = (horarios) => horarios.map((h) => h.inicio.slice(11, 16));
