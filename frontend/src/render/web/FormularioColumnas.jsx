import { Hijos } from '../Renderer.jsx';

// R5: formulario en columnas (2 en Web, 1 en Móvil); los campos van en los hijos.
export function FormularioColumnas({ nodo, props }) {
  return (
    <div className="formulario" style={{ '--columnas': props.columnas }}>
      <Hijos nodo={nodo} />
    </div>
  );
}
