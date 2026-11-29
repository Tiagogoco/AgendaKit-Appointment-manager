import { DateTime } from 'luxon';
import { ErrorApi } from '../middleware/errores.js';
import { buscarDelNegocio, cambiarEstado, listarDelNegocio } from '../modelos/citas.js';
import { aCitaDelPanel } from './formatoCita.js';
import { ESTADOS, puedeTransicionar } from './transiciones.js';

const ID_MAXIMO = 2147483647;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function citaNoEncontrada() {
  return new ErrorApi(404, 'CITA_NO_ENCONTRADA', 'No encontramos esa cita en tu negocio.');
}

function leerFecha(texto, nombre, zona) {
  const dia =
    typeof texto === 'string' && FECHA.test(texto) ? DateTime.fromISO(texto, { zone: zona }) : null;
  if (!dia?.isValid) {
    throw new ErrorApi(
      422,
      'PARAMETROS_INVALIDOS',
      `El parámetro "${nombre}" es obligatorio y debe tener formato AAAA-MM-DD (por ejemplo 2026-12-01).`
    );
  }
  return dia;
}

function leerId(texto) {
  if (!/^\d+$/.test(texto)) throw citaNoEncontrada();
  const id = Number(texto);
  if (id < 1 || id > ID_MAXIMO) throw citaNoEncontrada();
  return id;
}

export function crearServicioPanel({ listarCitas, buscarCita, actualizarEstado }) {
  async function verCitas(negocio, { desde, hasta }) {
    const zona = negocio.modelo.negocio.zonaHoraria;
    const primero = leerFecha(desde, 'desde', zona);
    const ultimo = leerFecha(hasta, 'hasta', zona);
    if (ultimo < primero) {
      throw new ErrorApi(
        422,
        'PARAMETROS_INVALIDOS',
        'La fecha "hasta" no puede ser anterior a "desde".'
      );
    }
    const filas = await listarCitas(
      negocio.id,
      primero.startOf('day').toJSDate(),
      ultimo.plus({ days: 1 }).startOf('day').toJSDate()
    );
    return { citas: filas.map((fila) => aCitaDelPanel(fila, negocio.modelo)) };
  }

  async function cambiarEstadoDeCita(negocio, idTexto, cuerpo) {
    const id = leerId(String(idTexto));
    const estado = cuerpo !== null && typeof cuerpo === 'object' ? cuerpo.estado : undefined;
    if (!ESTADOS.includes(estado)) {
      throw new ErrorApi(
        422,
        'DATOS_INVALIDOS',
        `El estado debe ser uno de: ${ESTADOS.join(', ')}.`,
        [{ campo: 'estado', mensaje: `Elige uno de: ${ESTADOS.join(', ')}.` }]
      );
    }

    const actual = await buscarCita(id, negocio.id);
    if (!actual) throw citaNoEncontrada();
    if (!puedeTransicionar(actual.estado, estado)) {
      throw transicionInvalida(actual.estado, estado);
    }

    const actualizada = await actualizarEstado(id, negocio.id, actual.estado, estado);
    if (!actualizada) {
      const ahora = await buscarCita(id, negocio.id);
      if (!ahora) throw citaNoEncontrada();
      throw transicionInvalida(ahora.estado, estado);
    }
    return aCitaDelPanel(actualizada, negocio.modelo);
  }

  return { verCitas, cambiarEstadoDeCita };
}

function transicionInvalida(desde, hacia) {
  return new ErrorApi(
    409,
    'TRANSICION_INVALIDA',
    `Una cita ${desde} no puede pasar a ${hacia}. Actualiza la lista: puede que su estado haya cambiado.`
  );
}

export const panelCitas = crearServicioPanel({
  listarCitas: listarDelNegocio,
  buscarCita: buscarDelNegocio,
  actualizarEstado: cambiarEstado,
});
