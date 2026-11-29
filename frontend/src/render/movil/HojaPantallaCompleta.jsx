import { useEffect, useRef } from 'react';
import { useInteraccion } from '../interaccion.js';

// R11 Móvil: hoja a pantalla completa, con los botones al alcance del pulgar.
export function HojaPantallaCompleta({ nodo, props }) {
  const { ejecutarAccion, procesando } = useInteraccion();
  const dialogo = useRef(null);

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    return () => d?.open && d.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="hoja-completa"
      aria-labelledby={`${nodo.id}-titulo`}
      onCancel={(e) => {
        e.preventDefault();
        ejecutarAccion(props.accionCancelar);
      }}
    >
      <div className="hoja-completa-cuerpo">
        <h2 id={`${nodo.id}-titulo`}>{props.etiqueta}</h2>
        <p>{props.texto}</p>
      </div>
      <div className="hoja-completa-acciones">
        <button
          type="button"
          className="boton boton-peligro boton-ancho"
          disabled={Boolean(procesando)}
          onClick={() => ejecutarAccion(props.accionConfirmar)}
        >
          Sí, cancelar cita
        </button>
        <button
          type="button"
          className="boton boton-secundario boton-ancho"
          onClick={() => ejecutarAccion(props.accionCancelar)}
        >
          No, volver
        </button>
      </div>
    </dialog>
  );
}
