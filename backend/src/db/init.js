import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cerrarPool, pool } from './pool.js';

const aqui = dirname(fileURLToPath(import.meta.url));

async function ejecutarEsquema() {
  const sql = await readFile(resolve(aqui, 'esquema.sql'), 'utf8');
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query(sql);
    await cliente.query('COMMIT');
    console.log('Esquema creado: usuarios, negocios, citas.');
  } catch (error) {
    await cliente.query('ROLLBACK');
    if (error.code === '42P07') {
      console.error(
        'Las tablas ya existen. Borra la base y vuelve a crearla (dropdb agendakit && createdb agendakit) antes de correr db:init.'
      );
    }
    throw error;
  } finally {
    cliente.release();
  }
}

try {
  await ejecutarEsquema();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await cerrarPool();
}
