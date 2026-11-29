import { Renderer } from '../Renderer.jsx';
import { AvisoGeneral } from '../comun/AvisoGeneral.jsx';
import { useFlujo } from '../comun/useFlujo.js';

// R1 Web: stepper horizontal con todos los pasos visibles.
export function StepperHorizontal({ nodo, props }) {
  const flujo = useFlujo(nodo);

  if (flujo.terminado) {
    return (
      <section className="flujo flujo-web" aria-label={props.titulo}>
        {flujo.avisosExito.map((aviso) => (
          <Renderer key={aviso.id} nodo={aviso} />
        ))}
      </section>
    );
  }

  return (
    <section className="flujo flujo-web" aria-label={props.titulo}>
      <ol className="stepper">
        {flujo.pasos.map((paso, i) => {
          const completo = flujo.estaCompleto(i);
          return (
            <li key={paso.id} className="stepper-item">
              <button
                type="button"
                className="stepper-boton"
                aria-current={i === flujo.indice ? 'step' : undefined}
                disabled={i > flujo.alcanzable}
                onClick={() => flujo.irAPaso(i)}
              >
                <span className="stepper-numero" aria-hidden="true">
                  {completo ? '✓' : i + 1}
                </span>
                <span>
                  {paso.props.titulo}
                  {completo ? <span className="solo-lector"> (completo)</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <AvisoGeneral aviso={flujo.aviso} />
      <Renderer nodo={flujo.paso} />

      <div className="flujo-navegacion">
        {flujo.indice > 0 ? (
          <button type="button" className="boton boton-secundario" onClick={flujo.retroceder}>
            Atrás
          </button>
        ) : null}
        {flujo.esUltimo ? null : (
          <button
            type="button"
            className="boton boton-primario"
            disabled={!flujo.listo}
            onClick={flujo.avanzar}
          >
            Continuar
          </button>
        )}
      </div>
    </section>
  );
}
