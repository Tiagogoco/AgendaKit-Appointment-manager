// Lógica pura del recorrido de un flujo PSM. No depende de React para poder probarla con node:test.

const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
const NOMBRES_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const NOMBRES_MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function recorrer(nodo, visitar) {
  visitar(nodo);
  nodo.hijos.forEach((hijo) => recorrer(hijo, visitar));
}

/** Pasos del flujo, en orden. */
export function pasosDe(flujo) {
  return flujo.hijos.filter((hijo) => hijo.componente === 'Paso');
}

/** Avisos que cuelgan directamente del flujo (por ejemplo, el mensaje de éxito). */
export function avisosDe(flujo, nivel) {
  return flujo.hijos.filter((hijo) => hijo.componente === 'Aviso' && hijo.props.nivel === nivel);
}

export function tieneValor(valor) {
  return valor !== undefined && valor !== '';
}

/**
 * Campos que el usuario debe llenar para dar por listo un nodo.
 * Un nodo con `props.campo` es obligatorio salvo que diga `obligatorio: false`.
 */
export function camposObligatorios(nodo) {
  const campos = [];
  recorrer(nodo, (n) => {
    if (n.props.campo && n.props.obligatorio !== false) campos.push(n.props.campo);
  });
  return campos;
}

export function pasoListo(paso, valores) {
  return camposObligatorios(paso).every((campo) => tieneValor(valores[campo]));
}

/** Índice del último paso al que se puede saltar: todos los anteriores deben estar listos. */
export function ultimoAlcanzable(pasos, valores) {
  const pendiente = pasos.findIndex((paso) => !pasoListo(paso, valores));
  return pendiente === -1 ? pasos.length - 1 : pendiente;
}

// --- Fechas: se trabaja con texto "YYYY-MM-DD" y aritmética en UTC para no depender de la zona del navegador.

function aFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

function aTexto(fecha) {
  return fecha.toISOString().slice(0, 10);
}

export function sumarDias(texto, dias) {
  const fecha = aFecha(texto);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return aTexto(fecha);
}

export function diaDeSemana(texto) {
  return DIAS[aFecha(texto).getUTCDay()];
}

export function fechaHabil(texto, { min, max, diasHabiles }) {
  return texto >= min && texto <= max && diasHabiles.includes(diaDeSemana(texto));
}

/** "sábado 5 de diciembre" */
export function fechaLarga(texto) {
  const fecha = aFecha(texto);
  return `${NOMBRES_DIA[fecha.getUTCDay()]} ${fecha.getUTCDate()} de ${NOMBRES_MES[fecha.getUTCMonth()]}`;
}

export function nombreMes(anio, mes) {
  const nombre = NOMBRES_MES[mes];
  return `${nombre[0].toUpperCase()}${nombre.slice(1)} de ${anio}`;
}

/**
 * Semanas (de lunes a domingo) del mes indicado. Cada celda es "YYYY-MM-DD" o null fuera del mes.
 * `mes` va de 0 a 11.
 */
export function semanasDelMes(anio, mes) {
  const primero = new Date(Date.UTC(anio, mes, 1));
  const dias = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const huecoInicial = (primero.getUTCDay() + 6) % 7;
  const celdas = Array.from({ length: huecoInicial }, () => null);
  for (let dia = 1; dia <= dias; dia++) celdas.push(aTexto(new Date(Date.UTC(anio, mes, dia))));
  while (celdas.length % 7) celdas.push(null);
  const semanas = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/** Hora "HH:MM" de un instante ISO 8601 que ya viene con el desfase del negocio (C5). */
export function horaDe(inicioIso) {
  return inicioIso.slice(11, 16);
}
