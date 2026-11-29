import { useEffect, useRef } from 'react';
import { diaDeSemana, fechaHabil, fechaLarga, sumarDias } from '../flujo.js';
import { alPresionarTecla, indiceTab } from '../comun/focoItinerante.js';
import { useInteraccion } from '../interaccion.js';

const ABREVIATURAS = {
  lun: 'lun',
  mar: 'mar',
  mie: 'mié',
  jue: 'jue',
  vie: 'vie',
  sab: 'sáb',
  dom: 'dom',
};
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function diasEntre(min, max) {
  const dias = [];
  for (let fecha = min; fecha <= max; fecha = sumarDias(fecha, 1)) dias.push(fecha);
  return dias;
}

// R3 Móvil: tira horizontal desplazable de días. Solo se muestran los días hábiles del rango.
export function TiraDias({ props }) {
  const { valores, cambiar } = useInteraccion();
  const elegida = valores[props.campo];
  const tira = useRef(null);
  const dias = diasEntre(props.min, props.max).filter((fecha) => fechaHabil(fecha, props));
  const tabDe = indiceTab(dias, elegida);

  useEffect(() => {
    tira.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [elegida]);

  return (
    <div className="tira-dias">
      <p className="seleccion-etiqueta" id="tira-dias-etiqueta">
        {props.etiqueta}
      </p>
      <div
        className="tira-dias-lista"
        ref={tira}
        role="group"
        aria-labelledby="tira-dias-etiqueta"
        onKeyDown={(e) =>
          alPresionarTecla(e, { ArrowLeft: -1, ArrowRight: 1, Home: 'inicio', End: 'fin' })
        }
      >
        {dias.map((fecha) => (
          <button
            key={fecha}
            type="button"
            className="tira-dia"
            data-itinerante
            tabIndex={tabDe(fecha)}
            aria-pressed={fecha === elegida}
            title={fechaLarga(fecha)}
            onClick={() => cambiar(props.campo, fecha)}
          >
            <span className="tira-dia-semana">{ABREVIATURAS[diaDeSemana(fecha)]}</span>
            <span className="tira-dia-numero">{Number(fecha.slice(8))}</span>
            <span className="tira-dia-mes">{MESES[Number(fecha.slice(5, 7)) - 1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
