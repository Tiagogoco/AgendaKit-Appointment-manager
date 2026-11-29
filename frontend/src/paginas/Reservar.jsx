import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { aPIM } from '@agendakit/modelado/transformaciones/aPIM.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { obtenerDisponibilidad, obtenerModelo } from '../api/cliente.js';
import { RendererRaiz } from '../render/Renderer.jsx';
import { fechaHabil, recorrer } from '../render/flujo.js';
import { catalogoWeb } from '../render/web/index.js';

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

export function Reservar() {
  const { slug } = useParams();
  const [modelo, setModelo] = useState(null);
  const [error, setError] = useState(null);
  const [valores, setValores] = useState({});
  const [pasoActual, setPasoActual] = useState(0);

  useEffect(() => {
    let vigente = true;
    obtenerModelo(slug)
      .then((datos) => vigente && setModelo(datos))
      .catch((fallo) => vigente && setError(fallo));
    return () => {
      vigente = false;
    };
  }, [slug]);

  // La cadena del intérprete: modelo → PIM → PSM. Se vuelve a ejecutar en cada elección.
  const psm = useMemo(() => {
    if (!modelo) return null;
    return aPSM(aPIM(modelo, contextoDe(valores)), 'web');
  }, [modelo, valores]);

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

  if (error) {
    return (
      <main className="pagina">
        <h1>Reservar</h1>
        <p role="alert">{error.mensaje}</p>
      </main>
    );
  }

  if (!modelo) {
    return (
      <main className="pagina">
        <p role="status">Cargando el modelo del negocio…</p>
      </main>
    );
  }

  return (
    <main className="pagina" style={{ '--color-primario': modelo.presentacion.colorPrimario }}>
      <header className="pagina-cabecera">
        <h1>{modelo.negocio.nombre}</h1>
        {modelo.presentacion.mensajeBienvenida ? (
          <p>{modelo.presentacion.mensajeBienvenida}</p>
        ) : null}
      </header>
      <RendererRaiz nodo={psm} catalogo={catalogoWeb} interaccion={interaccion} />
    </main>
  );
}
