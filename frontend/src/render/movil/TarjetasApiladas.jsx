import { AccionesRegistro, SinCitas, valorColumna } from '../comun/Citas.jsx';
import { useInteraccion } from '../interaccion.js';

// R9 Móvil: tarjetas apiladas, una por registro, con las mismas columnas que la tabla.
export function TarjetasApiladas({ props }) {
  const { registros } = useInteraccion();
  if (!registros.length) return <SinCitas />;
  return <ListaTarjetas registros={registros} props={props} />;
}

export function ListaTarjetas({ registros, props }) {
  return (
    <ul className="tarjetas-apiladas" aria-label={props.etiqueta}>
      {registros.map((registro) => (
        <li key={registro.id} className="tarjeta-registro">
          <dl>
            {props.columnas.map((c) => (
              <div key={c.campo} className="tarjeta-registro-fila">
                <dt>{c.etiqueta}</dt>
                <dd>{valorColumna(registro, c.campo)}</dd>
              </div>
            ))}
          </dl>
          <AccionesRegistro registro={registro} acciones={props.acciones} ancho />
        </li>
      ))}
    </ul>
  );
}
