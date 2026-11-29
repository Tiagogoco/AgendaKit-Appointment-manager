// Reglas R1–R8 para escritorio (PROYECTO.md §6.1, columna "PSM Web").

import { nodoPSM, reglasConservadas } from './comun.js';

export const reglasWeb = {
  ...reglasConservadas,

  // R1: stepper horizontal con todos los pasos visibles.
  Flujo: (nodo, t) => nodoPSM('StepperHorizontal', nodo, t),

  // R2: rejilla de tarjetas de 3 columnas.
  SeleccionUnica: (nodo, t) => nodoPSM('RejillaTarjetas', nodo, t, { columnas: 3 }),

  // R3: calendario mensual.
  SeleccionFecha: (nodo, t) => nodoPSM('CalendarioMensual', nodo, t),

  // R4: rejilla de chips.
  SeleccionHorario: (nodo, t) => nodoPSM('RejillaChips', nodo, t),

  // R5: formulario de 2 columnas.
  Formulario: (nodo, t) => nodoPSM('FormularioColumnas', nodo, t, { columnas: 2 }),

  // R7: panel lateral fijo.
  Resumen: (nodo, t) => nodoPSM('PanelResumenLateral', nodo, t),

  // R8: la acción primaria es un botón al final del paso.
  Accion: (nodo, t) =>
    nodoPSM(nodo.props.prioridad === 'primaria' ? 'BotonFinalPaso' : 'BotonSecundario', nodo, t),

  // R9: tabla con columnas. R12: si la lista abarca varios días (columna "dia"), no se traduce:
  // se reemplaza por una rejilla semana × horas.
  ListaDatos: (nodo, t) =>
    nodoPSM(
      nodo.props.columnas.some((c) => c.campo === 'dia') ? 'RejillaSemana' : 'TablaDatos',
      nodo,
      t
    ),

  // R11: modal.
  Confirmacion: (nodo, t) => nodoPSM('Modal', nodo, t),

  // R10: barra lateral.
  Navegacion: (nodo, t) => nodoPSM('BarraLateral', nodo, t),
};
