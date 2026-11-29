import { useState } from 'react';
import { fechaHabil, fechaLarga, nombreMes, semanasDelMes } from '../flujo.js';
import { useInteraccion } from '../interaccion.js';

const ENCABEZADOS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

function mesDe(texto) {
  const [anio, mes] = texto.split('-').map(Number);
  return { anio, mes: mes - 1 };
}

// R3 Web: calendario mensual. Solo se pueden elegir días dentro de [min, max] y en diasHabiles.
export function CalendarioMensual({ props }) {
  const { valores, cambiar } = useInteraccion();
  const elegida = valores[props.campo];
  const [vista, setVista] = useState(() => mesDe(elegida ?? props.min));
  const primero = mesDe(props.min);
  const ultimo = mesDe(props.max);
  const indiceVista = vista.anio * 12 + vista.mes;
  const mover = (delta) => {
    const indice = indiceVista + delta;
    setVista({ anio: Math.floor(indice / 12), mes: indice % 12 });
  };

  return (
    <div className="calendario">
      <p className="seleccion-etiqueta" id="calendario-etiqueta">
        {props.etiqueta}
      </p>
      <div className="calendario-cabecera">
        <button
          type="button"
          className="boton boton-secundario"
          onClick={() => mover(-1)}
          disabled={indiceVista <= primero.anio * 12 + primero.mes}
          aria-label="Mes anterior"
        >
          ‹
        </button>
        <p className="calendario-mes" aria-live="polite">
          {nombreMes(vista.anio, vista.mes)}
        </p>
        <button
          type="button"
          className="boton boton-secundario"
          onClick={() => mover(1)}
          disabled={indiceVista >= ultimo.anio * 12 + ultimo.mes}
          aria-label="Mes siguiente"
        >
          ›
        </button>
      </div>
      <table className="calendario-tabla" aria-labelledby="calendario-etiqueta">
        <thead>
          <tr>
            {ENCABEZADOS.map((dia) => (
              <th key={dia} scope="col">
                {dia}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanasDelMes(vista.anio, vista.mes).map((semana, i) => (
            <tr key={i}>
              {semana.map((fecha, j) => (
                <td key={j}>
                  {fecha ? (
                    <button
                      type="button"
                      className="calendario-dia"
                      disabled={!fechaHabil(fecha, props)}
                      aria-pressed={fecha === elegida}
                      aria-label={fechaLarga(fecha)}
                      onClick={() => cambiar(props.campo, fecha)}
                    >
                      {Number(fecha.slice(8))}
                    </button>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
