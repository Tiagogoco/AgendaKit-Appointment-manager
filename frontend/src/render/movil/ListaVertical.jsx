import { useInteraccion } from '../interaccion.js';

// R2 Móvil: lista vertical a ancho completo.
export function ListaVertical({ nodo, props }) {
  const { valores, cambiar } = useInteraccion();
  return (
    <fieldset className="seleccion">
      <legend>{props.etiqueta}</legend>
      <div className="lista-vertical">
        {props.opciones.map((opcion) => (
          <label key={String(opcion.valor)} className="tarjeta tarjeta-fila">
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
