import { avisosDe, pasoListo, pasosDe, ultimoAlcanzable } from '../flujo.js';
import { useInteraccion } from '../interaccion.js';

/** Estado de navegación de un nodo Flujo, compartido por el stepper Web y el flujo Móvil. */
export function useFlujo(nodo) {
  const { valores, pasoActual, irAPaso, resultado, validarPaso, aviso } = useInteraccion();
  const pasos = pasosDe(nodo);
  const alcanzable = ultimoAlcanzable(pasos, valores);
  const indice = Math.min(pasoActual, alcanzable);
  return {
    pasos,
    indice,
    paso: pasos[indice],
    alcanzable,
    esUltimo: indice === pasos.length - 1,
    listo: pasoListo(pasos[indice], valores),
    // Completo = ya se pasó por él y todos los anteriores están listos. El paso actual no se marca.
    estaCompleto: (i) => i !== indice && i < alcanzable,
    irAPaso: (i) => i <= alcanzable && irAPaso(i),
    // Antes de avanzar, la página puede validar los datos del paso (por ejemplo, el teléfono).
    avanzar: () => {
      if (validarPaso && !validarPaso(pasos[indice])) return;
      irAPaso(Math.min(indice + 1, alcanzable + 1, pasos.length - 1));
    },
    retroceder: () => irAPaso(Math.max(indice - 1, 0)),
    terminado: Boolean(resultado),
    avisosExito: avisosDe(nodo, 'exito'),
    aviso,
  };
}
