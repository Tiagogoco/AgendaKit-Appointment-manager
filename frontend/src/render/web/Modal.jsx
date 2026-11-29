import { useEffect, useRef } from 'react';
import { useInteraccion } from '../interaccion.js';

// R11 Web: modal. <dialog> con showModal() atrapa el foco y se cierra con Escape.
export function Modal({ nodo, props }) {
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
      className="modal"
      aria-labelledby={`${nodo.id}-titulo`}
      onCancel={(e) => {
        e.preventDefault();
        ejecutarAccion(props.accionCancelar);
      }}
    >
      <h2 id={`${nodo.id}-titulo`}>{props.etiqueta}</h2>
      <p>{props.texto}</p>
      <div className="modal-acciones">
        <button
          type="button"
          className="boton boton-secundario"
          onClick={() => ejecutarAccion(props.accionCancelar)}
        >
          No, volver
        </button>
        <button
          type="button"
          className="boton boton-peligro"
          disabled={Boolean(procesando)}
          onClick={() => ejecutarAccion(props.accionConfirmar)}
        >
          Sí, cancelar cita
        </button>
      </div>
    </dialog>
  );
}
