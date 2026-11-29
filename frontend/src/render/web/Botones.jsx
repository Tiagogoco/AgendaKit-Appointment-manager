import { useInteraccion } from '../interaccion.js';

function useAccion(props) {
  const { ejecutarAccion, enviando } = useInteraccion();
  return {
    deshabilitado: !ejecutarAccion || enviando,
    ejecutar: () => ejecutarAccion?.(props.accion),
    texto: enviando ? 'Enviando…' : props.etiqueta,
  };
}

// R8 Web: la acción primaria es un botón al final del paso.
export function BotonFinalPaso({ props }) {
  const accion = useAccion(props);
  return (
    <div className="accion-final">
      <button
        type="button"
        className="boton boton-primario"
        disabled={accion.deshabilitado}
        onClick={accion.ejecutar}
      >
        {accion.texto}
      </button>
    </div>
  );
}

export function BotonSecundario({ props }) {
  const accion = useAccion(props);
  return (
    <button
      type="button"
      className="boton boton-secundario"
      disabled={accion.deshabilitado}
      onClick={accion.ejecutar}
    >
      {accion.texto}
    </button>
  );
}

export { useAccion };
