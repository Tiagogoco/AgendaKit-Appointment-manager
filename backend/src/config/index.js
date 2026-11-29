import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const aqui = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(aqui, '../../.env') });

function requerido(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(
      `Falta la variable de entorno ${nombre}. Copia backend/.env.example a backend/.env y complétala.`
    );
  }
  return valor;
}

export const config = {
  puerto: Number(process.env.PORT ?? 3001),
  entorno: process.env.NODE_ENV ?? 'development',
  get urlBaseDatos() {
    return requerido('DATABASE_URL');
  },
  get secretoJwt() {
    return requerido('JWT_SECRET');
  },
};
