import { useInteraccion } from '../interaccion.js';

const ICONOS = { exito: '✓', error: '!', aviso: 'i' };

// Mensaje del PIM. El nivel se comunica con texto e ícono, no solo con color (RNF-03).
export function Aviso({ props }) {
  const { resultado } = useInteraccion();
  const detalle = props.nivel === 'exito' ? resultado?.detalle : null;
  return (
    <div
      className={`aviso aviso-${props.nivel}`}
      role={props.nivel === 'error' ? 'alert' : 'status'}
    >
      <span className="aviso-icono" aria-hidden="true">
        {ICONOS[props.nivel]}
      </span>
      <div>
        <p className="aviso-texto">{props.texto}</p>
        {detalle ? <p className="aviso-detalle">{detalle}</p> : null}
      </div>
    </div>
  );
}
