// PIM del panel del dueño (PROYECTO.md §5.1, CONTRATOS.md C3). Funciones puras, como aPIM.

/** Navegación del panel: citas, editor y la página pública del negocio (R10). */
export function aPIMNavegacion(negocio) {
  return {
    tipo: 'Navegacion',
    id: 'navegacion-panel',
    etiqueta: 'Secciones del panel',
    props: {
      items: [
        { etiqueta: 'Citas', ruta: '/panel' },
        { etiqueta: 'Editor', ruta: '/panel/editor' },
        { etiqueta: 'Mi página', ruta: `/n/${negocio.slug}` },
      ],
    },
    hijos: [],
  };
}

// PROYECTO.md §8.1: transiciones que puede hacer el dueño, y la acción del PIM que las dispara.
export const ACCIONES_CITA = {
  confirmar: 'confirmada',
  completar: 'completada',
  cancelar: 'cancelada',
};

export const TRANSICIONES = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['completada', 'cancelada'],
  completada: [],
  cancelada: [],
};

/** Acciones permitidas para una cita según su estado (solo las transiciones de §8.1). */
export function accionesPermitidas(estado) {
  return Object.entries(ACCIONES_CITA)
    .filter(([, destino]) => TRANSICIONES[estado]?.includes(destino))
    .map(([accion]) => accion);
}

const COLUMNAS = [
  { campo: 'hora', etiqueta: 'Hora' },
  { campo: 'cliente', etiqueta: 'Cliente' },
  { campo: 'servicio', etiqueta: 'Servicio' },
  { campo: 'empleado', etiqueta: 'Empleado' },
  { campo: 'estado', etiqueta: 'Estado' },
];

/**
 * Lista de citas del panel (R9). Con vista "semana" agrega la columna `dia`: una lista que
 * abarca varios días es la vista semanal, que las reglas reemplazan (R12).
 */
export function aPIMCitas({ vista = 'dia' } = {}) {
  const columnas = vista === 'semana' ? [{ campo: 'dia', etiqueta: 'Día' }, ...COLUMNAS] : COLUMNAS;
  return {
    tipo: 'ListaDatos',
    id: vista === 'semana' ? 'citas-semana' : 'citas-dia',
    etiqueta: vista === 'semana' ? 'Citas de la semana' : 'Citas del día',
    props: { columnas, acciones: Object.keys(ACCIONES_CITA) },
    hijos: [],
  };
}

/** Confirmación antes de cancelar una cita (R11): es una acción destructiva. */
export function aPIMConfirmacionCancelar(cita) {
  return {
    tipo: 'Confirmacion',
    id: `confirmar-cancelar-${cita.id}`,
    etiqueta: '¿Cancelar esta cita?',
    props: {
      texto: `Se cancelará la cita de ${cita.cliente.nombre} (${cita.servicio.nombre}). El horario quedará libre para otro cliente.`,
      accionConfirmar: 'cancelar',
      accionCancelar: 'volver',
    },
    hijos: [],
  };
}
