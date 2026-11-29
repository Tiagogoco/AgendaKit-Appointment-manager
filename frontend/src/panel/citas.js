// Utilidades puras del panel de citas (sin React, para probarlas con node:test).
import { diaDeSemana, fechaLarga, horaDe, sumarDias } from '../render/flujo.js';

const ABREVIATURAS = {
  lun: 'lun',
  mar: 'mar',
  mie: 'mié',
  jue: 'jue',
  vie: 'vie',
  sab: 'sáb',
  dom: 'dom',
};

export function hoyEnZona(zonaHoraria = 'America/Mexico_City', ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria }).format(ahora);
}

/** Los 7 días (lunes a domingo) de la semana que contiene `fecha`. */
export function semanaDe(fecha) {
  const desfase = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'].indexOf(diaDeSemana(fecha));
  const lunes = sumarDias(fecha, -desfase);
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

export function diaCorto(fecha) {
  return `${ABREVIATURAS[diaDeSemana(fecha)]} ${Number(fecha.slice(8))}`;
}

export function rangoTexto(vista, fecha) {
  if (vista === 'dia') {
    const texto = fechaLarga(fecha);
    return texto[0].toUpperCase() + texto.slice(1);
  }
  const dias = semanaDe(fecha);
  return `Semana del ${fechaLarga(dias[0])} al ${fechaLarga(dias[6])}`;
}

/** Convierte una cita de C5 en el registro que muestran las columnas de ListaDatos. */
export function registroDeCita(cita) {
  return {
    id: cita.id,
    dia: cita.inicio.slice(0, 10),
    diaTexto: diaCorto(cita.inicio.slice(0, 10)),
    hora: `${horaDe(cita.inicio)}–${horaDe(cita.fin)}`,
    inicio: cita.inicio,
    fin: cita.fin,
    cliente: cita.cliente.nombre,
    telefono: cita.cliente.telefono,
    servicio: cita.servicio.nombre,
    empleado: cita.empleado.nombre,
    estado: cita.estado,
    cita,
  };
}

export function minutosDe(iso) {
  const [h, m] = horaDe(iso).split(':').map(Number);
  return h * 60 + m;
}
