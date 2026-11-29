import { Hijos } from '../Renderer.jsx';

// Paso: se conserva igual en las dos plataformas. El Flujo decide cuál se muestra.
export function Paso({ nodo, props }) {
  const idTitulo = `${nodo.id}-titulo`;
  return (
    <section className="paso" aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className="paso-titulo">
        {props.titulo}
      </h2>
      <div className="paso-contenido">
        <Hijos nodo={nodo} />
      </div>
    </section>
  );
}
