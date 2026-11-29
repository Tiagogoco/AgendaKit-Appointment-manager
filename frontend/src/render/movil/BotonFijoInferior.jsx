import { useAccion } from '../web/Botones.jsx';

// R8 Móvil: la acción primaria es un botón fijo abajo, a ancho completo.
export function BotonFijoInferior({ props }) {
  const accion = useAccion(props);
  return (
    <div className="barra-fija">
      <button
        type="button"
        className="boton boton-primario boton-ancho"
        disabled={accion.deshabilitado}
        onClick={accion.ejecutar}
      >
        {accion.texto}
      </button>
    </div>
  );
}
