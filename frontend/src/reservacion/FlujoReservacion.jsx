import { useCallback, useMemo, useState } from 'react';
import { aPIM } from '@agendakit/modelado/transformaciones/aPIM.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { obtenerDisponibilidad } from '../api/cliente.js';
import { usePlataforma } from '../hooks/usePlataforma.js';
import { RendererRaiz } from '../render/Renderer.jsx';
import { fechaHabil, recorrer } from '../render/flujo.js';
import { catalogoMovil } from '../render/movil/index.js';
import { catalogoWeb } from '../render/web/index.js';

const CATALOGOS = { web: catalogoWeb, movil: catalogoMovil };

// Elecciones que dependen de otras: si cambia la de la izquierda, se borran las de la derecha.
const DEPENDIENTES = {
  servicioId: ['empleadoId', 'inicio'],
  empleadoId: ['inicio'],
  fecha: ['inicio'],
};

function contextoDe(valores) {
  const contexto = {};
  for (const campo of ['servicioId', 'empleadoId', 'fecha']) {
    if (valores[campo] !== undefined) contexto[campo] = valores[campo];
  }
  return contexto;
}

function propsDeFecha(pim) {
  let props = null;
  recorrer(pim, (nodo) => {
    if (nodo.tipo === 'SeleccionFecha') props = nodo.props;
  });
  return props;
}

/**
 * Flujo de reservación de un negocio: modelo → aPIM → aPSM → Renderer.
 * `plataforma` ("web" | "movil") la fuerza; si falta, se decide por el ancho de la ventana.
 */
export function FlujoReservacion({ modelo, slug, plataforma: forzada }) {
  const plataforma = usePlataforma(forzada);
  const [valores, setValores] = useState({});
  const [pasoActual, setPasoActual] = useState(0);

  // La cadena del intérprete: modelo → PIM → PSM. Se vuelve a ejecutar en cada elección.
  const psm = useMemo(
    () => aPSM(aPIM(modelo, contextoDe(valores)), plataforma),
    [modelo, valores, plataforma]
  );

  const cambiar = useCallback(
    (campo, valor) => {
      setValores((anteriores) => {
        const nuevos = { ...anteriores, [campo]: valor };
        for (const dependiente of DEPENDIENTES[campo] ?? []) delete nuevos[dependiente];
        // Si la fecha elegida deja de ser hábil (por ejemplo, al cambiar de empleado), se borra.
        if (nuevos.fecha && campo !== 'fecha') {
          const fecha = propsDeFecha(aPIM(modelo, contextoDe(nuevos)));
          if (fecha && !fechaHabil(nuevos.fecha, fecha)) delete nuevos.fecha;
        }
        return nuevos;
      });
    },
    [modelo]
  );

  const cargarHorarios = useCallback(
    ({ servicioId, empleadoId, fecha }) =>
      obtenerDisponibilidad(slug, { servicio: servicioId, empleado: empleadoId, fecha }),
    [slug]
  );

  const interaccion = useMemo(
    () => ({
      valores,
      cambiar,
      pasoActual,
      irAPaso: setPasoActual,
      cargarHorarios,
      errores: {},
      enviando: false,
      resultado: null,
    }),
    [valores, cambiar, pasoActual, cargarHorarios]
  );

  return (
    <div className={`reservacion reservacion-${plataforma}`} data-plataforma={plataforma}>
      <RendererRaiz nodo={psm} catalogo={CATALOGOS[plataforma]} interaccion={interaccion} />
    </div>
  );
}
