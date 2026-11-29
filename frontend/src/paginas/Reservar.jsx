import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { obtenerModelo } from '../api/cliente.js';
import { estiloDeColor } from '../estilos/color.js';
import { FlujoReservacion } from '../reservacion/FlujoReservacion.jsx';

// Página pública /n/:slug. La plataforma (Web o Móvil) la decide el ancho de la ventana.
export function Reservar() {
  const { slug } = useParams();
  const [modelo, setModelo] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let vigente = true;
    obtenerModelo(slug)
      .then((datos) => vigente && setModelo(datos))
      .catch((fallo) => vigente && setError(fallo));
    return () => {
      vigente = false;
    };
  }, [slug]);

  if (error) {
    return (
      <main className="pagina">
        <h1>Reservar</h1>
        <p role="alert">{error.mensaje}</p>
      </main>
    );
  }

  if (!modelo) {
    return (
      <main className="pagina">
        <p role="status">Cargando el modelo del negocio…</p>
      </main>
    );
  }

  return (
    <main className="pagina" style={estiloDeColor(modelo.presentacion.colorPrimario)}>
      <header className="pagina-cabecera">
        <h1>{modelo.negocio.nombre}</h1>
        {modelo.presentacion.mensajeBienvenida ? (
          <p>{modelo.presentacion.mensajeBienvenida}</p>
        ) : null}
      </header>
      <FlujoReservacion key={slug} modelo={modelo} slug={slug} />
    </main>
  );
}
