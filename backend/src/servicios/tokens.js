import jwt from 'jsonwebtoken';

const ALGORITMO = 'HS256';
export const EXPIRACION_POR_DEFECTO = '8h';

export function firmarToken(usuarioId, secreto, expiracion = EXPIRACION_POR_DEFECTO) {
  return jwt.sign({ sub: String(usuarioId) }, secreto, {
    algorithm: ALGORITMO,
    expiresIn: expiracion,
  });
}

export function verificarToken(token, secreto) {
  const datos = jwt.verify(token, secreto, { algorithms: [ALGORITMO] });
  return { usuarioId: Number(datos.sub) };
}

export function esTokenExpirado(error) {
  return error?.name === 'TokenExpiredError';
}
