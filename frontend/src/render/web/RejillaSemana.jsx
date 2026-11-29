import { useState } from 'react';
import { diaCorto, minutosDe } from '../../panel/citas.js';
import { AccionesRegistro, EstadoCita } from '../comun/Citas.jsx';
import { useInteraccion } from '../interaccion.js';

const PASO = 30; // minutos por fila

// R12 Web: rejilla semana × horas. Al elegir una cita se muestran sus datos y acciones debajo.
export function RejillaSemana({ props }) {
  const { registros, dias } = useInteraccion();
  const [elegidaId, setElegidaId] = useState(null);
  const elegida = registros.find((r) => r.id === elegidaId) ?? null;

  const inicios = registros.map((r) => minutosDe(r.inicio));
  const fines = registros.map((r) => minutosDe(r.fin));
  const desde = Math.min(9 * 60, ...inicios.map((m) => Math.floor(m / 60) * 60));
  const hasta = Math.max(20 * 60, ...fines.map((m) => Math.ceil(m / 60) * 60));
  const filas = (hasta - desde) / PASO;

  return (
    <div>
      <div
        className="rejilla-semana"
        style={{ gridTemplateRows: `auto repeat(${filas}, 22px)` }}
        role="grid"
        aria-label={props.etiqueta}
      >
        <div className="rejilla-esquina" />
        {dias.map((dia, i) => (
          <div key={dia} className="rejilla-dia" style={{ gridColumn: i + 2 }} role="columnheader">
            {diaCorto(dia)}
          </div>
        ))}
        {Array.from({ length: filas / 2 }, (_, i) => (
          <div key={i} className="rejilla-hora" style={{ gridRow: `${i * 2 + 2} / span 2` }}>
            {String(desde / 60 + i).padStart(2, '0')}:00
          </div>
        ))}
        {dias.map((dia, i) => (
          <div
            key={`fondo-${dia}`}
            className="rejilla-columna"
            style={{ gridColumn: i + 2, gridRow: `2 / span ${filas}` }}
          />
        ))}
        {registros.map((registro) => {
          const columna = dias.indexOf(registro.dia) + 2;
          const fila = Math.floor((minutosDe(registro.inicio) - desde) / PASO) + 2;
          const alto = Math.max(
            1,
            Math.ceil((minutosDe(registro.fin) - minutosDe(registro.inicio)) / PASO)
          );
          return (
            <button
              key={registro.id}
              type="button"
              className={`rejilla-cita estado-fondo-${registro.estado}`}
              style={{ gridColumn: columna, gridRow: `${fila} / span ${alto}` }}
              aria-pressed={registro.id === elegidaId}
              onClick={() => setElegidaId(registro.id === elegidaId ? null : registro.id)}
            >
              <span className="rejilla-cita-hora">{registro.hora.split('–')[0]}</span>{' '}
              {registro.cliente}
            </button>
          );
        })}
      </div>

      {elegida ? (
        <section className="detalle-cita" aria-label="Cita elegida">
          <div>
            <p className="detalle-cita-titulo">
              {elegida.cliente} · {elegida.servicio}
            </p>
            <p>
              {elegida.diaTexto}, {elegida.hora} con {elegida.empleado} ·{' '}
              <EstadoCita estado={elegida.estado} />
            </p>
          </div>
          <AccionesRegistro registro={elegida} acciones={props.acciones} />
        </section>
      ) : (
        <p className="lista-vacia">Elige una cita de la rejilla para ver sus acciones.</p>
      )}
    </div>
  );
}
