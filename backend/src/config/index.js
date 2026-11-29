import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const aqui = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(aqui, '../../.env') });

const FRONTEND_COMPILADO = resolve(aqui, '../../../frontend/dist');
const SECRETOS_DE_EJEMPLO = ['cambia-esto'];
const LARGO_MINIMO_SECRETO = 32;

function requerido(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(
      `Falta la variable de entorno ${nombre}. Copia backend/.env.example a backend/.env y complétala.`
    );
  }
  return valor;
}

export function leerOrigenes(texto) {
  return (texto ?? '')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);
}

export function problemasDeConfiguracion(env = process.env) {
  const problemas = [];
  if (!env.DATABASE_URL) problemas.push('Falta DATABASE_URL (la dirección de PostgreSQL).');

  const secreto = env.JWT_SECRET ?? '';
  if (!secreto) {
    problemas.push('Falta JWT_SECRET.');
  } else if (SECRETOS_DE_EJEMPLO.includes(secreto) || secreto.length < LARGO_MINIMO_SECRETO) {
    problemas.push(
      `JWT_SECRET es demasiado débil: debe tener al menos ${LARGO_MINIMO_SECRETO} caracteres y no ser el valor de ejemplo. ` +
        "Genera uno con: node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\""
    );
  }

  for (const origen of leerOrigenes(env.CORS_ORIGINS)) {
    let valido = false;
    try {
      const url = new URL(origen);
      valido = ['http:', 'https:'].includes(url.protocol) && url.origin === origen;
    } catch {
      valido = false;
    }
    if (!valido) {
      problemas.push(
        `CORS_ORIGINS contiene "${origen}", que no es un origen válido. Usa el formato https://dominio.com, sin barra final ni ruta.`
      );
    }
  }
  return problemas;
}

const esProduccion = (process.env.NODE_ENV ?? 'development') === 'production';

export const config = {
  puerto: Number(process.env.PORT ?? 3001),
  entorno: process.env.NODE_ENV ?? 'development',
  esProduccion,
  get urlBaseDatos() {
    return requerido('DATABASE_URL');
  },
  get secretoJwt() {
    return requerido('JWT_SECRET');
  },
  get corsOrigenes() {
    if (process.env.CORS_ORIGINS !== undefined) return leerOrigenes(process.env.CORS_ORIGINS);
    return esProduccion ? [] : undefined;
  },
  get frontendCompilado() {
    if (process.env.FRONTEND_DIST) return resolve(process.env.FRONTEND_DIST);
    return esProduccion ? FRONTEND_COMPILADO : undefined;
  },
  existeFrontendCompilado() {
    const carpeta = this.frontendCompilado;
    return Boolean(carpeta) && existsSync(resolve(carpeta, 'index.html'));
  },
};
