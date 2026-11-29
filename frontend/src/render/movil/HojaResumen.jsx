import { ListaResumen } from '../web/PanelResumenLateral.jsx';

// R7 Móvil: hoja inferior colapsable. <details> la hace plegable con teclado y lector de pantalla.
export function HojaResumen({ props }) {
  return (
    <details className="resumen hoja-resumen" open>
      <summary className="hoja-resumen-titulo">{props.etiqueta}</summary>
      <ListaResumen items={props.items} />
    </details>
  );
}
