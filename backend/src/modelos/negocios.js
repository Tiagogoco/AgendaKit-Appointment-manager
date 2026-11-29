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
    'SELECT id, slug, modelo, version, actualizado_en FROM negocios WHERE usuario_id = $1',
    [usuarioId]
  );
  return rows[0] ?? null;
}

export async function guardarModelo(negocioId, modelo, versionEsperada) {
  const { rows } = await consultar(
    `UPDATE negocios
        SET modelo = $2, version = version + 1, actualizado_en = now()
      WHERE id = $1 AND version = $3
      RETURNING version`,
    [negocioId, JSON.stringify(modelo), versionEsperada]
  );
  return rows[0] ?? null;
}
