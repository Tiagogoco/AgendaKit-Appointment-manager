import { useCallback, useMemo, useState } from 'react';
import { aPIM } from '@agendakit/modelado/transformaciones/aPIM.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { crearCita, obtenerDisponibilidad } from '../api/cliente.js';
import { usePlataforma } from '../hooks/usePlataforma.js';
import { RendererRaiz } from '../render/Renderer.jsx';
import { fechaHabil, fechaLarga, horaDe, pasosDe, recorrer } from '../render/flujo.js';
import { validarCampos } from '../render/validacion.js';
import { catalogoMovil } from '../render/movil/index.js';
import { catalogoWeb } from '../render/web/index.js';

const CATALOGOS = { web: catalogoWeb, movil: catalogoMovil };

// Elecciones que dependen de otras: si cambia la de la izquierda, se borran las de la derecha.
const DEPENDIENTES = {
  servicioId: ['empleadoId', 'inicio'],
  empleadoId: ['inicio'],
  fecha: ['inicio'],
};

// Contexto de C3 a partir de los valores capturados. Los campos del cliente se guardan con su
// `props.campo` del PIM ("cliente.nombre"…) y aPIM los recibe agrupados en `cliente`.
function contextoDe(valores) {
  const contexto = {};
  for (const campo of ['servicioId', 'empleadoId', 'fecha', 'inicio']) {
    if (valores[campo] !== undefined) contexto[campo] = valores[campo];
  }
  const cliente = {};
  for (const campo of ['nombre', 'telefono', 'email']) {
    const valor = valores[`cliente.${campo}`];
    if (valor !== undefined) cliente[campo] = valor;
  }
  if (Object.keys(cliente).length) contexto.cliente = cliente;
  return contexto;
}

function indicePasoDe(psm, campo) {
  return pasosDe(psm).findIndex((paso) => {
    let contiene = false;
    recorrer(paso, (nodo) => {
      if (nodo.props.campo === campo) contiene = true;
    });
    return contiene;
  });
}

function textoOpcional(valor) {
  const texto = (valor ?? '').trim();
  return texto || null;
}

// "Sábado 5 de diciembre a las 10:30 con Luis."
function detalleDeCita(cita) {
  const texto = `${fechaLarga(cita.inicio.slice(0, 10))} a las ${horaDe(cita.inicio)} con ${cita.empleado.nombre}.`;
  return texto[0].toUpperCase() + texto.slice(1);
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
export function FlujoReservacion({ modelo, slug, plataforma: forzada, vistaPrevia = false }) {
  const plataforma = usePlataforma(forzada);
  const [valores, setValores] = useState({});
  const [pasoActual, setPasoActual] = useState(0);
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [recargaHorarios, setRecargaHorarios] = useState(0);

  // La cadena del intérprete: modelo → PIM → PSM. Se vuelve a ejecutar en cada elección.
  const psm = useMemo(
    () => aPSM(aPIM(modelo, contextoDe(valores)), plataforma),
    [modelo, valores, plataforma]
  );

  const cambiar = useCallback(
    (campo, valor) => {
      setErrores(({ [campo]: _quitado, ...resto }) => resto);
      setAviso(null);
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

  // Valida en el navegador los campos de un paso antes de avanzar (mismas reglas que el backend).
  const validarPaso = useCallback(
    (paso) => {
      const encontrados = validarCampos(paso, valores);
      setErrores(encontrados);
      return Object.keys(encontrados).length === 0;
    },
    [valores]
  );

  const confirmar = useCallback(async () => {
    const encontrados = validarCampos(psm, valores);
    if (Object.keys(encontrados).length) {
      setErrores(encontrados);
      setPasoActual(indicePasoDe(psm, Object.keys(encontrados)[0]));
      return;
    }

    setEnviando(true);
    setAviso(null);
    try {
      const cita = await crearCita(slug, {
        servicioId: valores.servicioId,
        empleadoId: valores.empleadoId ?? null,
        inicio: valores.inicio,
        cliente: {
          nombre: valores['cliente.nombre'].trim(),
          telefono: valores['cliente.telefono'].trim(),
          email: textoOpcional(valores['cliente.email']),
        },
      });
      setResultado({ cita, detalle: detalleDeCita(cita) });
    } catch (error) {
      if (error.codigo === 'HORARIO_OCUPADO') {
        // §8.2: volver a "Horario" conservando servicio, empleado y datos del cliente.
        setValores(({ inicio: _ocupado, ...resto }) => resto);
        setRecargaHorarios((n) => n + 1);
        setAviso({ nivel: 'error', texto: error.mensaje });
        setPasoActual(indicePasoDe(psm, 'inicio'));
      } else if (error.codigo === 'DATOS_INVALIDOS' && Array.isArray(error.detalles)) {
        // §8.2: mensajes junto a cada campo; se conserva todo lo capturado.
        const porCampo = Object.fromEntries(error.detalles.map((d) => [d.campo, d.mensaje]));
        setErrores(porCampo);
        setAviso({ nivel: 'error', texto: error.mensaje });
        const indice = indicePasoDe(psm, error.detalles[0]?.campo);
        if (indice >= 0) setPasoActual(indice);
      } else {
        setAviso({ nivel: 'error', texto: error.mensaje });
      }
    } finally {
      setEnviando(false);
    }
  }, [psm, valores, slug]);

  const ejecutarAccion = useCallback(
    (accion) => {
      if (accion === 'confirmar-cita') confirmar();
    },
    [confirmar]
  );

  const interaccion = useMemo(
    () => ({
      valores,
      cambiar,
      pasoActual,
      irAPaso: setPasoActual,
      cargarHorarios,
      recargaHorarios,
      validarPaso,
      // En la vista previa del editor no se reservan citas: el botón queda deshabilitado.
      ejecutarAccion: vistaPrevia ? undefined : ejecutarAccion,
      errores,
      aviso,
      enviando,
      resultado,
    }),
    [
      valores,
      cambiar,
      pasoActual,
      cargarHorarios,
      recargaHorarios,
      validarPaso,
      ejecutarAccion,
      vistaPrevia,
      errores,
      aviso,
      enviando,
      resultado,
    ]
  );

  return (
    <div className={`reservacion reservacion-${plataforma}`} data-plataforma={plataforma}>
      <RendererRaiz nodo={psm} catalogo={CATALOGOS[plataforma]} interaccion={interaccion} />
    </div>
  );
}
