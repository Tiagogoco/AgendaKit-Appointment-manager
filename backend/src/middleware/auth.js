import { ErrorApi } from './errores.js';
import { autenticacion } from '../servicios/autenticacion.js';

const ENCABEZADO = /^Bearer\s+(\S+)$/i;

export function crearAutenticar(servicio) {
  return async function autenticar(req, res, next) {
    try {
      const coincidencia = ENCABEZADO.exec(req.get('Authorization') ?? '');
      if (!coincidencia) {
        throw new ErrorApi(
          401,
          'NO_AUTORIZADO',
          'Inicia sesión para continuar. Falta el encabezado Authorization: Bearer <token>.'
        );
      }
      const { usuarioId, negocio } = await servicio.negocioDelToken(coincidencia[1]);
      req.usuarioId = usuarioId;
      req.negocio = negocio;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const autenticar = crearAutenticar(autenticacion);
