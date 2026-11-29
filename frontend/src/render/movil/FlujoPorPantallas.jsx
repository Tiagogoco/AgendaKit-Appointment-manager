import { Renderer } from '../Renderer.jsx';
import { AvisoGeneral } from '../comun/AvisoGeneral.jsx';
import { useFlujo } from '../comun/useFlujo.js';

// R1 Móvil: un paso por pantalla, con barra de progreso y botón "Atrás".
export function FlujoPorPantallas({ nodo, props }) {
  const flujo = useFlujo(nodo);
  const total = flujo.pasos.length;

  if (flujo.terminado) {
    return (
      <section className="flujo flujo-movil" aria-label={props.titulo}>
        {flujo.avisosExito.map((aviso) => (
          <Renderer key={aviso.id} nodo={aviso} />
        ))}
      </section>
    );
  }

  return (
    <section className="flujo flujo-movil" aria-label={props.titulo}>
      <div className="movil-encabezado">
        {flujo.indice > 0 ? (
          <button type="button" className="boton boton-secundario" onClick={flujo.retroceder}>
            ‹ Atrás
          </button>
        ) : null}
        <p className="movil-progreso-texto">
          Paso {flujo.indice + 1} de {total}
        </p>
      </div>
      <div
        className="movil-progreso"
        role="progressbar"
        aria-label="Progreso de la reservación"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={flujo.indice + 1}
        aria-valuetext={`Paso ${flujo.indice + 1} de ${total}: ${flujo.paso.props.titulo}`}
      >
        <div
          className="movil-progreso-barra"
          style={{ width: `${((flujo.indice + 1) / total) * 100}%` }}
        />
      </div>

      <AvisoGeneral aviso={flujo.aviso} />
      <Renderer nodo={flujo.paso} />

      {flujo.esUltimo ? null : (
        <div className="barra-fija">
          <button
            type="button"
            className="boton boton-primario boton-ancho"
            disabled={!flujo.listo}
            onClick={flujo.avanzar}
          >
            Continuar
          </button>
        </div>
      )}
    </section>
  );
}
