import { consultar } from '../db/pool.js';

export async function buscarPorEmail(email) {
  const { rows } = await consultar(
    'SELECT id, email, password_hash FROM usuarios WHERE lower(email) = lower($1)',
    [email]
  );
  return rows[0] ?? null;
}
