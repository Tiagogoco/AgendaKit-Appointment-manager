import { responderMock } from './mock.js';

const BASE = '/api';
const CLAVE_TOKEN = 'agendakit.token';
const USAR_MOCK = import.meta.env.VITE_USAR_MOCK === 'true';

export class ErrorApi extends Error {
  constructor({ codigo, mensaje, detalles = null, estado = 0 }) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.codigo = codigo;
    this.mensaje = mensaje;
    this.detalles = detalles;
    this.estado = estado;
  }
}

export function leerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

export function guardarToken(token) {
  try {
    localStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Sin almacenamiento disponible: la sesión solo vive en memoria.
  }
}

export function borrarToken() {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que borrar.
  }
}

function deCuerpoDeError(cuerpo, estado) {
  const detalle = cuerpo?.error;
  return new ErrorApi({
    codigo: detalle?.codigo ?? 'ERROR_INTERNO',
    mensaje: detalle?.mensaje ?? 'Ocurrió un error inesperado. Intenta de nuevo.',
    detalles: detalle?.detalles ?? null,
    estado,
  });
}

export async function peticion(ruta, opciones = {}) {
  if (USAR_MOCK) {
    const { estado, cuerpo } = responderMock(ruta, opciones);
    if (estado >= 400) throw deCuerpoDeError(cuerpo, estado);
    return cuerpo;
  }

  const cabeceras = { ...(opciones.headers ?? {}) };
  if (opciones.body && !cabeceras['Content-Type']) {
    cabeceras['Content-Type'] = 'application/json';
  }
  const token = leerToken();
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, { ...opciones, headers: cabeceras });
  } catch {
    throw new ErrorApi({
      codigo: 'ERROR_INTERNO',
      mensaje: 'No se pudo contactar al servidor. Revisa tu conexión.',
    });
  }

  const texto = await respuesta.text();
  let cuerpo = null;
  let legible = true;
  if (texto) {
    try {
      cuerpo = JSON.parse(texto);
    } catch {
      legible = false;
    }
  }

  if (!respuesta.ok) throw deCuerpoDeError(legible ? cuerpo : null, respuesta.status);
  if (!legible) {
    throw new ErrorApi({
      codigo: 'ERROR_INTERNO',
      mensaje: 'El servidor respondió algo que no se pudo entender. Intenta de nuevo.',
      estado: respuesta.status,
    });
  }
  return cuerpo;
}

export function obtenerModelo(slug) {
  return peticion(`/n/${slug}/modelo`);
}

export function obtenerDisponibilidad(slug, { servicio, empleado, fecha }) {
  const parametros = new URLSearchParams({ servicio, fecha });
  if (empleado) parametros.set('empleado', empleado);
  return peticion(`/n/${slug}/disponibilidad?${parametros}`);
}

export function crearCita(slug, cita) {
  return peticion(`/n/${slug}/citas`, { method: 'POST', body: JSON.stringify(cita) });
}

export function iniciarSesion(credenciales) {
  return peticion('/auth/login', { method: 'POST', body: JSON.stringify(credenciales) });
}
