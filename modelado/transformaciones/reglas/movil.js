// Reglas R1–R8 para móvil (PROYECTO.md §6.1, columna "PSM Móvil").

import { nodoPSM, reglasConservadas } from './comun.js';

export const reglasMovil = {
  ...reglasConservadas,

  // R1: un paso por pantalla, con barra de progreso y botón "Atrás".
  Flujo: (nodo, t) => nodoPSM('FlujoPorPantallas', nodo, t),

  // R2: lista vertical a ancho completo.
  SeleccionUnica: (nodo, t) => nodoPSM('ListaVertical', nodo, t),

  // R3: tira horizontal desplazable de días.
  SeleccionFecha: (nodo, t) => nodoPSM('TiraDias', nodo, t),

  // R4: chips en 2 columnas con área táctil de al menos 44 px.
  SeleccionHorario: (nodo, t) =>
    nodoPSM('ChipsDosColumnas', nodo, t, { columnas: 2, areaTactilMin: 44 }),

  // R5: formulario de 1 columna; el Campo pone type="tel" / type="email".
  Formulario: (nodo, t) => nodoPSM('FormularioColumnas', nodo, t, { columnas: 1 }),

  // R7: hoja inferior colapsable.
  Resumen: (nodo, t) => nodoPSM('HojaResumen', nodo, t),

  // R8: la acción primaria es un botón fijo abajo, a ancho completo.
  Accion: (nodo, t) =>
    nodoPSM(nodo.props.prioridad === 'primaria' ? 'BotonFijoInferior' : 'BotonSecundario', nodo, t),

  // R10: barra de pestañas inferior.
  Navegacion: (nodo, t) => nodoPSM('PestanasInferiores', nodo, t),
};
