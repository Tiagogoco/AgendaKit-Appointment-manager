import { NavLink } from 'react-router-dom';

const ICONOS = { '/panel': '▤', '/panel/editor': '✎' };

function Enlaces({ items }) {
  return (
    <ul className="navegacion-lista">
      {items.map((item) => (
        <li key={item.ruta}>
          <NavLink to={item.ruta} end className="navegacion-enlace">
            <span className="navegacion-icono" aria-hidden="true">
              {ICONOS[item.ruta] ?? '↗'}
            </span>
            <span>{item.etiqueta}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

// R10 Web: barra lateral.
export function BarraLateral({ props }) {
  return (
    <nav className="barra-lateral" aria-label={props.etiqueta}>
      <p className="barra-lateral-marca">AgendaKit</p>
      <Enlaces items={props.items} />
    </nav>
  );
}

// R10 Móvil: barra de pestañas inferior.
export function PestanasInferiores({ props }) {
  return (
    <nav className="pestanas-inferiores" aria-label={props.etiqueta}>
      <Enlaces items={props.items} />
    </nav>
  );
}
