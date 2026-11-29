import { diaCorto } from '../../panel/citas.js';
import { SinCitas } from '../comun/Citas.jsx';
import { useInteraccion } from '../interaccion.js';
import { ListaTarjetas } from './TarjetasApiladas.jsx';

// R12 Móvil (reemplazo): la rejilla de 7 días no cabe en 360 px. Se rediseña como agenda de un
// día con selector de día; la tarea "ver qué citas hay y atenderlas" se conserva.
export function AgendaPorDia({ props }) {
  const { registros, dias, diaElegido, elegirDia } = useInteraccion();
  const delDia = registros.filter((r) => r.dia === diaElegido);
  const columnas = props.columnas.filter((c) => c.campo !== 'dia');
  return (
    <div>
      <div className="selector-dia" role="group" aria-label="Día de la semana">
        {dias.map((dia) => {
          const cuantas = registros.filter((r) => r.dia === dia).length;
          return (
            <button
              key={dia}
              type="button"
              className="selector-dia-boton"
              aria-pressed={dia === diaElegido}
              aria-label={`${diaCorto(dia)}: ${cuantas} ${cuantas === 1 ? 'cita' : 'citas'}`}
              onClick={() => elegirDia(dia)}
            >
              <span>{diaCorto(dia)}</span>
              <span className="selector-dia-cuenta">{cuantas}</span>
            </button>
          );
        })}
      </div>
      {delDia.length ? (
        <ListaTarjetas registros={delDia} props={{ ...props, columnas }} />
      ) : (
        <SinCitas />
      )}
    </div>
  );
}
