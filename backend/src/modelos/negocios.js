import { consultar } from '../db/pool.js';

export async function buscarPorSlug(slug) {
  const { rows } = await consultar(
    'SELECT id, slug, modelo, version FROM negocios WHERE slug = $1',
    [slug]
  );
  return rows[0] ?? null;
}

export async function buscarPorUsuario(usuarioId) {
  const { rows } = await consultar(
    'SELECT id, slug, modelo, version FROM negocios WHERE usuario_id = $1',
    [usuarioId]
  );
  return rows[0] ?? null;
}
