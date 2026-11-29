// Utilidades compartidas por las reglas de todas las plataformas.

/**
 * Construye un nodo PSM (C4) a partir de un nodo PIM (C3).
 * `props` lleva la etiqueta y todas las props del PIM, más las que agregue la regla.
 */
export function nodoPSM(componente, nodo, transformar, propsExtra = {}) {
  return {
    componente,
    id: nodo.id,
    props: { etiqueta: nodo.etiqueta, ...nodo.props, ...propsExtra },
    hijos: nodo.hijos.map(transformar),
  };
}

// Reglas que se conservan igual en todas las plataformas.
// Paso y Mensaje no están en la tabla R1–R12 de PROYECTO.md §6.1: se conservan
// (la plataforma solo cambia cómo se recorren, que decide la regla del Flujo).
export const reglasConservadas = {
  Paso: (nodo, t) => nodoPSM('Paso', nodo, t),
  Campo: (nodo, t) => nodoPSM('Campo', nodo, t), // R6
  Mensaje: (nodo, t) => nodoPSM('Aviso', nodo, t),
};
