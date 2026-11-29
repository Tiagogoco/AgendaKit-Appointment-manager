import { useEffect, useRef, useState } from 'react';
import { fechaHabil, fechaLarga, nombreMes, semanasDelMes } from '../flujo.js';
import { alPresionarTecla, indiceTab } from '../comun/focoItinerante.js';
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
  const semanas = semanasDelMes(vista.anio, vista.mes);
  const tabDe = indiceTab(semanas.flat().filter(Boolean), elegida, (f) => fechaHabil(f, props));
  const tabla = useRef(null);
  const enfocarAlCambiar = useRef(null);
  const mover = (delta) => {
    const indice = indiceVista + delta;
    setVista({ anio: Math.floor(indice / 12), mes: indice % 12 });
  };
  const limiteInferior = indiceVista <= primero.anio * 12 + primero.mes;
  const limiteSuperior = indiceVista >= ultimo.anio * 12 + ultimo.mes;

  // Con las flechas, al salir del mes se pasa al siguiente o al anterior y se enfoca su
  // primer (o último) día habilitado, como el patrón de calendario de ARIA.
  const alSalir = (direccion) => {
    if ((direccion > 0 && limiteSuperior) || (direccion < 0 && limiteInferior)) return;
    enfocarAlCambiar.current = direccion > 0 ? 'primero' : 'ultimo';
    mover(direccion);
  };
  useEffect(() => {
    if (!enfocarAlCambiar.current) return;
    const dias = [
      ...(tabla.current?.querySelectorAll('button[data-itinerante]:not(:disabled)') ?? []),
    ];
    (enfocarAlCambiar.current === 'primero' ? dias[0] : dias.at(-1))?.focus();
    enfocarAlCambiar.current = null;
  }, [vista]);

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
          disabled={limiteInferior}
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
          disabled={limiteSuperior}
          aria-label="Mes siguiente"
        >
          ›
        </button>
      </div>
      <table
        ref={tabla}
        className="calendario-tabla"
        aria-labelledby="calendario-etiqueta"
        onKeyDown={(e) =>
          alPresionarTecla(
            e,
            {
              ArrowLeft: -1,
              ArrowRight: 1,
              ArrowUp: -7,
              ArrowDown: 7,
              Home: 'inicio',
              End: 'fin',
            },
            alSalir
          )
        }
      >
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
          {semanas.map((semana, i) => (
            <tr key={i}>
              {semana.map((fecha, j) => (
                <td key={j}>
                  {fecha ? (
                    <button
                      type="button"
                      className="calendario-dia"
                      data-itinerante
                      tabIndex={tabDe(fecha)}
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
