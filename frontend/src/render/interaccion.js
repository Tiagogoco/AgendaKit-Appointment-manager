import { createContext, useContext } from 'react';

/**
 * Lo que la página le da a los componentes renderizados:
 *
 * - valores: elecciones y datos capturados, indexados por `props.campo` del PIM.
 * - cambiar(campo, valor): informa una elección (`onCambio` de DEV-B.md B-04). La página
 *   actualiza el contexto y vuelve a ejecutar aPIM → aPSM.
 * - pasoActual / irAPaso(indice): navegación del flujo.
 * - cargarHorarios({ servicioId, empleadoId, fecha }): promesa con la respuesta de disponibilidad (C5).
 * - ejecutarAccion(accion): ejecuta una `Accion` del PIM (por ejemplo, "confirmar-cita").
 * - validarPaso(paso): valida los datos de un paso antes de avanzar; devuelve true si son válidos.
 * - recargaHorarios: contador que obliga a volver a consultar la disponibilidad.
 * - enviando, errores (por campo), aviso (general), resultado: estado de la acción en curso.
 */
export const Interaccion = createContext(null);
export const Catalogo = createContext({});

export function useInteraccion() {
  const interaccion = useContext(Interaccion);
  if (!interaccion) throw new Error('Falta el proveedor de Interaccion alrededor del Renderer.');
  return interaccion;
}

export function useCatalogo() {
  return useContext(Catalogo);
}
