import { useInteraccion } from '../interaccion.js';

// R2 Web: rejilla de tarjetas (3 columnas). Es un grupo de radios para que funcione con teclado.
export function RejillaTarjetas({ nodo, props }) {
  const { valores, cambiar } = useInteraccion();
  return (
    <fieldset className="seleccion">
      <legend>{props.etiqueta}</legend>
      <div className="rejilla-tarjetas" style={{ '--columnas': props.columnas }}>
        {props.opciones.map((opcion) => (
          <label key={String(opcion.valor)} className="tarjeta">
            <input
              type="radio"
              name={nodo.id}
              checked={valores[props.campo] === opcion.valor}
              onChange={() => cambiar(props.campo, opcion.valor)}
            />
            <span className="tarjeta-titulo">{opcion.titulo}</span>
            {opcion.detalle ? <span className="tarjeta-detalle">{opcion.detalle}</span> : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
