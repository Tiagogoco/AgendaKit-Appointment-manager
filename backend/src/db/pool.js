import pg from 'pg';
import { config } from '../config/index.js';

export const pool = new pg.Pool({ connectionString: config.urlBaseDatos });

export function consultar(sql, parametros) {
  return pool.query(sql, parametros);
}

export async function cerrarPool() {
  await pool.end();
}
