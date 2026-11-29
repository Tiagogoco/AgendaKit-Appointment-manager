// R7 Web: panel lateral fijo con las elecciones actuales.
export function PanelResumenLateral({ props }) {
  return (
    <aside className="resumen resumen-lateral" aria-label={props.etiqueta}>
      <h3 className="resumen-titulo">{props.etiqueta}</h3>
      <ListaResumen items={props.items} />
    </aside>
  );
}

export function ListaResumen({ items }) {
  if (!items.length) return <p>Todavía no has elegido nada.</p>;
  return (
    <dl className="resumen-lista">
      {items.map((item) => (
        <div key={item.etiqueta} className="resumen-item">
          <dt>{item.etiqueta}</dt>
          <dd>{item.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
