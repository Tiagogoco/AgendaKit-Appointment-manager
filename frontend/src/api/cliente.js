import { responderMock } from './mock.js';

const BASE = '/api';
const CLAVE_TOKEN = 'agendakit.token';
const CLAVE_NEGOCIO = 'agendakit.negocio';

// Se emite cuando la API responde 401 en una ruta con sesión: el panel cierra la sesión y
// manda al login (B-08).
export const EVENTO_SESION_CERRADA = 'agendakit:sesion-cerrada';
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
    localStorage.removeItem(CLAVE_NEGOCIO);
  } catch {
    // Nada que borrar.
  }
}

export function guardarNegocio(negocio) {
  try {
    localStorage.setItem(CLAVE_NEGOCIO, JSON.stringify(negocio));
  } catch {
    // Sin almacenamiento: el panel funciona, pero sin el nombre del negocio al recargar.
  }
}

export function leerNegocio() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_NEGOCIO)) ?? null;
  } catch {
    return null;
  }
}

function alRechazarSesion(ruta, estado) {
  if (estado !== 401 || ruta === '/auth/login') return;
  borrarToken();
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_SESION_CERRADA));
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
    const { estado, cuerpo } = responderMock(ruta, opciones, leerToken());
    if (estado >= 400) {
      alRechazarSesion(ruta, estado);
      throw deCuerpoDeError(cuerpo, estado);
    }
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

  if (!respuesta.ok) {
    alRechazarSesion(ruta, respuesta.status);
    throw deCuerpoDeError(legible ? cuerpo : null, respuesta.status);
  }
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

export async function iniciarSesion(credenciales) {
  const respuesta = await peticion('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credenciales),
  });
  guardarToken(respuesta.token);
  guardarNegocio(respuesta.negocio);
  return respuesta;
}

export function cerrarSesion() {
  borrarToken();
}

export function obtenerCitas({ desde, hasta }) {
  return peticion(`/panel/citas?${new URLSearchParams({ desde, hasta })}`);
}

export function cambiarEstadoCita(id, estado) {
  return peticion(`/panel/citas/${id}`, { method: 'PATCH', body: JSON.stringify({ estado }) });
}

export function obtenerModeloPanel() {
  return peticion('/panel/modelo');
}

export function publicarModelo(modelo, version) {
  return peticion('/panel/modelo', { method: 'PUT', body: JSON.stringify({ modelo, version }) });
}
