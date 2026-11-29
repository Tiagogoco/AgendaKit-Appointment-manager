import { DateTime } from 'luxon';

const TELEFONO = /^[0-9]{10}$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_CON_ZONA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const esTexto = (valor) => typeof valor === 'string';
const esObjeto = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor);

export function validarDatosCita(cuerpo) {
  if (!esObjeto(cuerpo)) {
    return {
      datos: null,
      errores: [{ campo: 'cuerpo', mensaje: 'Envía los datos de la cita como un objeto JSON.' }],
    };
  }

  const errores = [];
  const error = (campo, mensaje) => errores.push({ campo, mensaje });

  const servicioId = cuerpo.servicioId;
  if (!esTexto(servicioId) || servicioId.trim() === '') {
    error('servicioId', 'Elige un servicio.');
  }

  const empleadoId = cuerpo.empleadoId ?? null;
  if (empleadoId !== null && (!esTexto(empleadoId) || empleadoId.trim() === '')) {
    error(
      'empleadoId',
      'El empleado debe ser un identificador o null para "cualquiera disponible".'
    );
  }

  let inicio = null;
  if (!esTexto(cuerpo.inicio) || !ISO_CON_ZONA.test(cuerpo.inicio)) {
    error(
      'inicio',
      'La fecha y hora deben tener formato ISO 8601 con zona, por ejemplo 2026-12-05T10:00:00-06:00.'
    );
  } else {
    inicio = DateTime.fromISO(cuerpo.inicio, { setZone: true });
    if (!inicio.isValid) {
      error('inicio', 'La fecha y hora no existen en el calendario. Revísalas.');
      inicio = null;
    }
  }

  const cliente = esObjeto(cuerpo.cliente) ? cuerpo.cliente : {};
  const nombre = esTexto(cliente.nombre) ? cliente.nombre.trim() : '';
  if (nombre.length < 1 || nombre.length > 100) {
    error('cliente.nombre', 'Escribe tu nombre (hasta 100 caracteres).');
  }

  const telefono = esTexto(cliente.telefono) ? cliente.telefono.trim() : '';
  if (!TELEFONO.test(telefono)) {
    error('cliente.telefono', 'El teléfono debe tener 10 dígitos.');
  }

  let email = null;
  if (cliente.email !== undefined && cliente.email !== null && cliente.email !== '') {
    const texto = esTexto(cliente.email) ? cliente.email.trim() : '';
    if (!CORREO.test(texto) || texto.length > 120) {
      error('cliente.email', 'El correo no tiene un formato válido. Revísalo o déjalo vacío.');
    } else {
      email = texto;
    }
  }

  if (errores.length > 0) return { datos: null, errores };
  return {
    datos: {
      servicioId: servicioId.trim(),
      empleadoId: empleadoId?.trim() ?? null,
      inicio,
      cliente: { nombre, telefono, email },
    },
    errores: [],
  };
}
