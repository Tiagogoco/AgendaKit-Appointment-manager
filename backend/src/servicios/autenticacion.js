import bcrypt from 'bcrypt';
import { config } from '../config/index.js';
import { ErrorApi } from '../middleware/errores.js';
import { buscarPorUsuario } from '../modelos/negocios.js';
import { buscarPorEmail } from '../modelos/usuarios.js';
import { esTokenExpirado, firmarToken, verificarToken } from './tokens.js';

const HASH_SIN_USUARIO = bcrypt.hashSync('contrasena-que-no-pertenece-a-nadie', 10);
const LARGO_MAXIMO_EMAIL = 120;
const LARGO_MAXIMO_PASSWORD = 128;

const noAutorizado = (mensaje) => new ErrorApi(401, 'NO_AUTORIZADO', mensaje);

export function validarCredenciales(cuerpo) {
  const errores = [];
  const esObjeto = cuerpo !== null && typeof cuerpo === 'object' && !Array.isArray(cuerpo);
  const email = esObjeto ? cuerpo.email : undefined;
  const password = esObjeto ? cuerpo.password : undefined;

  if (typeof email !== 'string' || email.trim() === '' || email.length > LARGO_MAXIMO_EMAIL) {
    errores.push({ campo: 'email', mensaje: 'Escribe tu correo.' });
  }
  if (typeof password !== 'string' || password === '' || password.length > LARGO_MAXIMO_PASSWORD) {
    errores.push({ campo: 'password', mensaje: 'Escribe tu contraseña.' });
  }
  if (errores.length > 0) return { datos: null, errores };
  return { datos: { email: email.trim(), password }, errores: [] };
}

export function crearAutenticacion({
  buscarUsuarioPorEmail,
  buscarNegocioPorUsuario,
  obtenerSecreto,
  expiracion,
}) {
  async function iniciarSesion(cuerpo) {
    const { datos, errores } = validarCredenciales(cuerpo);
    if (errores.length > 0) {
      throw new ErrorApi(422, 'DATOS_INVALIDOS', 'Escribe tu correo y tu contraseña.', errores);
    }

    const usuario = await buscarUsuarioPorEmail(datos.email);
    const coincide = await bcrypt.compare(
      datos.password,
      usuario ? usuario.password_hash : HASH_SIN_USUARIO
    );
    if (!usuario || !coincide) {
      throw new ErrorApi(
        401,
        'CREDENCIALES_INVALIDAS',
        'El correo o la contraseña no son correctos. Revísalos e intenta de nuevo.'
      );
    }

    const negocio = await buscarNegocioPorUsuario(usuario.id);
    if (!negocio) throw noAutorizado('Tu cuenta no tiene un negocio asignado.');

    return {
      token: firmarToken(usuario.id, obtenerSecreto(), expiracion),
      negocio: { slug: negocio.slug, nombre: negocio.modelo.negocio.nombre },
    };
  }

  async function negocioDelToken(token) {
    let usuarioId;
    try {
      ({ usuarioId } = verificarToken(token, obtenerSecreto()));
    } catch (error) {
      throw noAutorizado(
        esTokenExpirado(error)
          ? 'Tu sesión expiró. Inicia sesión de nuevo.'
          : 'Tu sesión no es válida. Inicia sesión de nuevo.'
      );
    }
    const negocio = await buscarNegocioPorUsuario(usuarioId);
    if (!negocio) throw noAutorizado('Tu sesión no es válida. Inicia sesión de nuevo.');
    return { usuarioId, negocio };
  }

  return { iniciarSesion, negocioDelToken };
}

export const autenticacion = crearAutenticacion({
  buscarUsuarioPorEmail: buscarPorEmail,
  buscarNegocioPorUsuario: buscarPorUsuario,
  obtenerSecreto: () => config.secretoJwt,
});
