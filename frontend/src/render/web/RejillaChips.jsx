import { horaDe } from '../flujo.js';
import { useHorarios } from '../comun/useHorarios.js';
import { useInteraccion } from '../interaccion.js';

// R4 Web: rejilla de chips con los horarios que devuelve la API de disponibilidad.
export function RejillaChips({ nodo, props }) {
  const { valores, cambiar } = useInteraccion();
  const horarios = useHorarios();
  return (
    <fieldset className="seleccion">
      <legend>{props.etiqueta}</legend>
      <EstadoHorarios horarios={horarios} />
      {horarios.estado === 'listo' ? (
        <div className="rejilla-chips">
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

export function EstadoHorarios({ horarios }) {
  const textos = {
    'sin-fecha': 'Elige un día para ver los horarios.',
    cargando: 'Buscando horarios disponibles…',
    vacio: 'No hay horarios disponibles ese día. Prueba con otro.',
  };
  if (horarios.estado === 'error') {
    return (
      <p className="seleccion-estado" role="alert">
        {horarios.error.mensaje}
      </p>
    );
  }
  const texto = textos[horarios.estado];
  return texto ? (
    <p className="seleccion-estado" role="status">
      {texto}
    </p>
  ) : null;
}
