import { DateTime } from 'luxon';
import { ErrorApi } from '../middleware/errores.js';
import { buscarPorSlug } from '../modelos/negocios.js';
import { citasActivasEntre, esViolacionDeExclusion, insertarCita } from '../modelos/citas.js';
import { calcularHorarios } from './disponibilidad.js';
import { validarDatosCita } from './validarCita.js';

const aIso = (instante, zona) =>
  DateTime.fromJSDate(instante, { zone: zona }).toISO({ suppressMilliseconds: true });

function datoInvalido(campo, mensaje) {
  return new ErrorApi(422, 'DATOS_INVALIDOS', mensaje, [{ campo, mensaje }]);
}

function parametroInvalido(mensaje) {
  return new ErrorApi(422, 'PARAMETROS_INVALIDOS', mensaje);
}

function horarioOcupado() {
  return new ErrorApi(
    409,
    'HORARIO_OCUPADO',
    'Ese horario acaba de ocuparse. Elige otro; tus datos se guardaron.'
  );
}

async function obtenerNegocio(slug) {
  const negocio = await buscarPorSlug(slug);
  if (!negocio) {
    throw new ErrorApi(
      404,
      'NEGOCIO_NO_ENCONTRADO',
      `No existe un negocio con la dirección "${slug}".`
    );
  }
  return negocio;
}

async function citasDelDia(negocioId, fecha, zona) {
  const dia = DateTime.fromISO(fecha, { zone: zona });
  return citasActivasEntre(
    negocioId,
    dia.startOf('day').toJSDate(),
    dia.plus({ days: 1 }).startOf('day').toJSDate()
  );
}

export async function obtenerModelo(slug) {
  const negocio = await obtenerNegocio(slug);
  return negocio.modelo;
}

export async function consultarDisponibilidad(
  slug,
  { servicio, empleado, fecha },
  ahora = new Date()
) {
  const negocio = await obtenerNegocio(slug);
  if (typeof servicio !== 'string' || servicio === '') {
    throw parametroInvalido('Falta el parámetro "servicio" con el id del servicio.');
  }
  if (typeof fecha !== 'string' || fecha === '') {
    throw parametroInvalido('Falta el parámetro "fecha" con formato AAAA-MM-DD.');
  }
  if (empleado !== undefined && typeof empleado !== 'string') {
    throw parametroInvalido('El parámetro "empleado" debe ser un solo id.');
  }

  const modelo = negocio.modelo;
  const parametros = { modelo, servicioId: servicio, empleadoId: empleado, fecha, ahora };
  calcularHorarios({ ...parametros, citasActivas: [] });
  const citasActivas = await citasDelDia(negocio.id, fecha, modelo.negocio.zonaHoraria);
  const horarios = calcularHorarios({ ...parametros, citasActivas });
  return { fecha, servicio, horarios };
}

export async function crearCita(slug, cuerpo, ahora = new Date()) {
  const negocio = await obtenerNegocio(slug);
  const { datos, errores } = validarDatosCita(cuerpo);
  if (errores.length > 0) {
    throw new ErrorApi(422, 'DATOS_INVALIDOS', 'Revisa los datos de la cita.', errores);
  }

  const modelo = negocio.modelo;
  const zona = modelo.negocio.zonaHoraria;
  const servicio = modelo.servicios.find((s) => s.id === datos.servicioId);
  if (!servicio) throw datoInvalido('servicioId', 'Ese servicio no existe en este negocio.');

  if (datos.empleadoId) {
    const elegido = modelo.empleados.find((e) => e.id === datos.empleadoId);
    if (!elegido) throw datoInvalido('empleadoId', 'Ese empleado no existe en este negocio.');
    if (!elegido.servicios.includes(servicio.id)) {
      throw datoInvalido(
        'empleadoId',
        `${elegido.nombre} no ofrece el servicio "${servicio.nombre}".`
      );
    }
  }

  const inicio = datos.inicio.setZone(zona);
  const parametros = {
    modelo,
    servicioId: servicio.id,
    empleadoId: datos.empleadoId,
    fecha: inicio.toISODate(),
    ahora,
  };
  const buscar = (horarios) =>
    horarios.find((h) => DateTime.fromISO(h.inicio).toMillis() === inicio.toMillis());

  let sinCitas;
  try {
    sinCitas = calcularHorarios({ ...parametros, citasActivas: [] });
  } catch (error) {
    if (error instanceof ErrorApi) throw datoInvalido('inicio', error.message);
    throw error;
  }
  if (!buscar(sinCitas)) {
    throw datoInvalido(
      'inicio',
      'Ese horario no está disponible para el servicio elegido. Elige uno de los horarios que se ofrecen.'
    );
  }

  const citasActivas = await citasDelDia(negocio.id, parametros.fecha, zona);
  const horario = buscar(calcularHorarios({ ...parametros, citasActivas }));
  if (!horario) throw horarioOcupado();

  const fin = inicio.plus({ minutes: servicio.duracionMin });
  const candidatos = datos.empleadoId ? [datos.empleadoId] : horario.empleados;
  let guardada = null;
  let empleadoAsignado = null;
  for (const empleadoId of candidatos) {
    try {
      guardada = await insertarCita({
        negocioId: negocio.id,
        servicioId: servicio.id,
        servicioNombre: servicio.nombre,
        empleadoId,
        inicio: inicio.toJSDate(),
        fin: fin.toJSDate(),
        cliente: datos.cliente,
      });
      empleadoAsignado = modelo.empleados.find((e) => e.id === empleadoId);
      break;
    } catch (error) {
      if (!esViolacionDeExclusion(error)) throw error;
    }
  }
  if (!guardada) throw horarioOcupado();

  return {
    id: guardada.id,
    estado: guardada.estado,
    inicio: aIso(guardada.inicio, zona),
    fin: aIso(guardada.fin, zona),
    servicio: { id: servicio.id, nombre: servicio.nombre },
    empleado: { id: empleadoAsignado.id, nombre: empleadoAsignado.nombre },
  };
}
