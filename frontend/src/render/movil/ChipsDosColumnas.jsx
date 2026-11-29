import { horaDe } from '../flujo.js';
import { useHorarios } from '../comun/useHorarios.js';
import { useInteraccion } from '../interaccion.js';
import { EstadoHorarios } from '../web/RejillaChips.jsx';

// R4 Móvil: chips en 2 columnas con área táctil de al menos 44 px.
export function ChipsDosColumnas({ nodo, props }) {
  const { valores, cambiar } = useInteraccion();
  const horarios = useHorarios();
  return (
    <fieldset className="seleccion">
      <legend>{props.etiqueta}</legend>
      <EstadoHorarios horarios={horarios} />
      {horarios.estado === 'listo' ? (
        <div
          className="chips-columnas"
          style={{ '--columnas': props.columnas, '--alto-chip': `${props.areaTactilMin}px` }}
        >
          {horarios.horarios.map((horario) => (
            <label key={horario.inicio} className="chip">
              <input
                type="radio"
                name={nodo.id}
                checked={valores[props.campo] === horario.inicio}
                onChange={() => cambiar(props.campo, horario.inicio)}
              />
              <span>{horaDe(horario.inicio)}</span>
            </label>
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}
