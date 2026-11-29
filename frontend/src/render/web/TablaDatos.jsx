import { AccionesRegistro, SinCitas, valorColumna } from '../comun/Citas.jsx';
import { useInteraccion } from '../interaccion.js';

// R9 Web: tabla con columnas.
export function TablaDatos({ props }) {
  const { registros } = useInteraccion();
  if (!registros.length) return <SinCitas />;
  return (
    <div className="tabla-contenedor">
      <table className="tabla-datos">
        <caption className="solo-lector">{props.etiqueta}</caption>
        <thead>
          <tr>
            {props.columnas.map((c) => (
              <th key={c.campo} scope="col">
                {c.etiqueta}
              </th>
            ))}
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {registros.map((registro) => (
            <tr key={registro.id}>
              {props.columnas.map((c) => (
                <td key={c.campo}>{valorColumna(registro, c.campo)}</td>
              ))}
              <td>
                <AccionesRegistro registro={registro} acciones={props.acciones} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
