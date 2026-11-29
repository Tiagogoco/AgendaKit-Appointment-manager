import { DateTime } from 'luxon';
import { ErrorApi } from '../middleware/errores.js';

const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
const ESTADOS_QUE_OCUPAN = ['pendiente', 'confirmada'];
const MS_POR_MINUTO = 60000;

function parametroInvalido(mensaje) {
  return new ErrorApi(422, 'PARAMETROS_INVALIDOS', mensaje);
}

function aInstante(valor, zona, nombre) {
  let instante;
  if (valor instanceof Date) instante = DateTime.fromJSDate(valor, { zone: zona });
  else if (typeof valor === 'number') instante = DateTime.fromMillis(valor, { zone: zona });
  else if (typeof valor === 'string') instante = DateTime.fromISO(valor, { zone: zona });
  if (!instante?.isValid) {
    throw new TypeError(`${nombre} debe ser una fecha válida (Date, ISO 8601 o milisegundos).`);
  }
  return instante;
}

function leerFecha(fecha, zona) {
  const dia =
    typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
      ? DateTime.fromISO(fecha, { zone: zona })
      : null;
  if (!dia?.isValid) {
    throw parametroInvalido(
      'La fecha debe tener formato AAAA-MM-DD y ser un día real del calendario.'
    );
  }
  return dia;
}

function comprobarRango(dia, ahora, diasMaxAdelanto) {
  const dias = Math.round(dia.diff(ahora.startOf('day'), 'days').days);
  if (dias < 0) {
    throw parametroInvalido('Esa fecha ya pasó. Elige hoy o un día posterior.');
  }
  if (dias > diasMaxAdelanto) {
    const limite = ahora.startOf('day').plus({ days: diasMaxAdelanto }).toISODate();
    throw parametroInvalido(
      `Solo se puede reservar con hasta ${diasMaxAdelanto} días de anticipación (hasta el ${limite}).`
    );
  }
}

function bloquesDelDia(modelo, empleado, dia) {
  const nombreDia = DIAS[dia.weekday - 1];
  const bloques = empleado.horario.length > 0 ? empleado.horario : modelo.horario;
  return bloques.filter((b) => b.dia === nombreDia);
}

function aHora(dia, hhmm) {
  const [hora, minuto] = hhmm.split(':').map(Number);
  return dia.set({ hour: hora, minute: minuto, second: 0, millisecond: 0 });
}

function iniciosPosibles(modelo, empleado, servicio, dia) {
  const { intervaloMin } = modelo.reglas;
  const iniciosPorMs = new Map();
  for (const bloque of bloquesDelDia(modelo, empleado, dia)) {
    const finBloque = aHora(dia, bloque.fin);
    for (
      let inicio = aHora(dia, bloque.inicio);
      inicio.plus({ minutes: servicio.duracionMin }) <= finBloque;
      inicio = inicio.plus({ minutes: intervaloMin })
    ) {
      iniciosPorMs.set(inicio.toMillis(), inicio);
    }
  }
  return [...iniciosPorMs.values()];
}

function citasQueOcupan(citasActivas, empleadoId, zona) {
  return citasActivas
    .filter((c) => c.empleadoId === empleadoId)
    .filter((c) => c.estado === undefined || ESTADOS_QUE_OCUPAN.includes(c.estado))
    .map((c) => ({
      inicio: aInstante(c.inicio, zona, 'cita.inicio').toMillis(),
      fin: aInstante(c.fin, zona, 'cita.fin').toMillis(),
    }));
}

export function calcularHorarios({ modelo, servicioId, empleadoId, fecha, citasActivas, ahora }) {
  const zona = modelo.negocio.zonaHoraria;
  const servicio = modelo.servicios.find((s) => s.id === servicioId);
  if (!servicio) {
    throw parametroInvalido(`El servicio "${servicioId}" no existe en este negocio.`);
  }

  let candidatos = modelo.empleados.filter((e) => e.servicios.includes(servicio.id));
  if (empleadoId) {
    const elegido = modelo.empleados.find((e) => e.id === empleadoId);
    if (!elegido) {
      throw parametroInvalido(`El empleado "${empleadoId}" no existe en este negocio.`);
    }
    if (!elegido.servicios.includes(servicio.id)) {
      throw parametroInvalido(`${elegido.nombre} no ofrece el servicio "${servicio.nombre}".`);
    }
    candidatos = [elegido];
  }

  const instanteAhora = aInstante(ahora, zona, 'ahora');
  const dia = leerFecha(fecha, zona);
  comprobarRango(dia, instanteAhora, modelo.reglas.diasMaxAdelanto);

  const primerInicioPermitido = instanteAhora.plus({ hours: modelo.reglas.anticipacionMinHoras });
  const duracionMs = servicio.duracionMin * MS_POR_MINUTO;
  const porInicio = new Map();

  for (const empleado of candidatos) {
    const ocupadas = citasQueOcupan(citasActivas ?? [], empleado.id, zona);
    for (const inicio of iniciosPosibles(modelo, empleado, servicio, dia)) {
      if (inicio < primerInicioPermitido) continue;
      const ms = inicio.toMillis();
      if (ocupadas.some((c) => ms < c.fin && ms + duracionMs > c.inicio)) continue;
      if (!porInicio.has(ms)) porInicio.set(ms, { inicio, empleados: [] });
      porInicio.get(ms).empleados.push(empleado.id);
    }
  }

  return [...porInicio.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, { inicio, empleados }]) => ({
      inicio: inicio.toISO({ suppressMilliseconds: true }),
      empleados,
    }));
}
