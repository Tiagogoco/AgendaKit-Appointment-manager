// Utilidades puras del editor: rutas de C2 ("servicios[0].duracionMin") y edición inmutable.

/** "servicios[0].duracionMin" → ['servicios', 0, 'duracionMin'] */
export function partesDeRuta(ruta) {
  const partes = [];
  for (const [, nombre, indice] of ruta.matchAll(/([^.[\]]+)|\[(\d+)\]/g)) {
    partes.push(indice !== undefined ? Number(indice) : nombre);
  }
  return partes;
}

/** id del control del formulario que edita esa ruta. */
export function idDeRuta(ruta) {
  return `ed-${partesDeRuta(ruta).join('-')}`;
}

const SECCIONES = {
  negocio: 'negocio',
  servicios: 'servicios',
  empleados: 'empleados',
  horario: 'horario',
  reglas: 'reglas',
  presentacion: 'presentacion',
};

/** Pestaña del editor donde vive una ruta; lo que no tiene formulario va a la pestaña JSON. */
export function seccionDeRuta(ruta) {
  return SECCIONES[partesDeRuta(ruta)[0]] ?? 'json';
}

/** Copia de `objeto` con `valor` en la ruta (arreglo de partes). No modifica el original. */
export function conValor(objeto, partes, valor) {
  if (!partes.length) return valor;
  const [primera, ...resto] = partes;
  const copia = Array.isArray(objeto) ? [...objeto] : { ...objeto };
  copia[primera] = conValor(objeto?.[primera], resto, valor);
  return copia;
}

export function sinElemento(objeto, partes, indice) {
  const lista = partes.reduce((o, p) => o?.[p], objeto) ?? [];
  return conValor(
    objeto,
    partes,
    lista.filter((_, i) => i !== indice)
  );
}

export function conElemento(objeto, partes, elemento) {
  const lista = partes.reduce((o, p) => o?.[p], objeto) ?? [];
  return conValor(objeto, partes, [...lista, elemento]);
}

/** Errores de C2 agrupados por ruta, para marcar cada control. */
export function erroresPorRuta(errores) {
  const mapa = {};
  for (const error of errores) (mapa[error.ruta] ??= []).push(error.mensaje);
  return mapa;
}
