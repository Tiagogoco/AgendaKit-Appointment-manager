import { Catalogo, Interaccion, useCatalogo } from './interaccion.js';
import './render.css';

/** Renderiza un nodo PSM con el componente del catálogo de la plataforma. */
export function Renderer({ nodo }) {
  const catalogo = useCatalogo();
  const Componente = catalogo[nodo.componente];
  if (!Componente) return <ComponenteFaltante nodo={nodo} />;
  return <Componente nodo={nodo} props={nodo.props} />;
}

/** Renderiza los hijos de un nodo, en orden. */
export function Hijos({ nodo }) {
  return nodo.hijos.map((hijo) => <Renderer key={hijo.id} nodo={hijo} />);
}

/** Punto de entrada: fija el catálogo de la plataforma y la interacción de la página. */
export function RendererRaiz({ nodo, catalogo, interaccion }) {
  return (
    <Catalogo.Provider value={catalogo}>
      <Interaccion.Provider value={interaccion}>
        <Renderer nodo={nodo} />
      </Interaccion.Provider>
    </Catalogo.Provider>
  );
}

// Un componente que no existe en el catálogo no rompe la página: se avisa y se sigue.
function ComponenteFaltante({ nodo }) {
  return (
    <div className="componente-faltante" role="alert">
      <strong>Sin componente &quot;{nodo.componente}&quot;</strong> en el catálogo de esta
      plataforma (nodo <code>{nodo.id}</code>).
    </div>
  );
}
