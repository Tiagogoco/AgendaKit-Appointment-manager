export const ESTADOS = ['pendiente', 'confirmada', 'completada', 'cancelada'];

export const TRANSICIONES = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['completada', 'cancelada'],
  completada: [],
  cancelada: [],
};

export function puedeTransicionar(desde, hacia) {
  return TRANSICIONES[desde]?.includes(hacia) ?? false;
}
