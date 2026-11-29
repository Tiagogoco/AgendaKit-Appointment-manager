import { estiloDeColor } from '../estilos/color.js';
import { FlujoReservacion } from '../reservacion/FlujoReservacion.jsx';

const MARCOS = {
  web: { titulo: 'Web', ancho: 1024, escala: 0.34 },
  movil: { titulo: 'Móvil (360 px)', ancho: 360, escala: 0.62 },
};

// Un marco de vista previa con la plataforma forzada (B-05). El contenido se dibuja a su ancho
// real y se escala; el `transform` hace que los elementos fijos (botón fijo de Móvil) queden
// dentro del marco y no en la ventana.
export function MarcoVistaPrevia({ modelo, plataforma }) {
  const { titulo, ancho, escala } = MARCOS[plataforma];
  return (
    <figure className="marco-previa">
      <figcaption>{titulo}</figcaption>
      <div className="marco-previa-ventana" style={{ width: ancho * escala, height: 520 }}>
        <div
          className="marco-previa-contenido"
          style={{
            width: ancho,
            height: 520 / escala,
            transform: `scale(${escala})`,
            ...estiloDeColor(modelo.presentacion.colorPrimario),
          }}
          inert
        >
          <header className="pagina-cabecera">
            <h1>{modelo.negocio.nombre}</h1>
            {modelo.presentacion.mensajeBienvenida ? (
              <p>{modelo.presentacion.mensajeBienvenida}</p>
            ) : null}
          </header>
          <FlujoReservacion
            modelo={modelo}
            slug={modelo.negocio.id}
            plataforma={plataforma}
            vistaPrevia
          />
        </div>
      </div>
    </figure>
  );
}

export function VistaPreviaDoble({ modelo, desactualizada }) {
  return (
    <section className="vista-previa" aria-label="Vista previa">
      <div className="vista-previa-cabecera">
        <h2>Vista previa</h2>
        {desactualizada ? (
          <p className="vista-previa-nota" role="status">
            El modelo tiene errores: se muestra la última versión válida.
          </p>
        ) : null}
      </div>
      <div className="vista-previa-marcos">
        <MarcoVistaPrevia modelo={modelo} plataforma="web" />
        <MarcoVistaPrevia modelo={modelo} plataforma="movil" />
      </div>
    </section>
  );
}
