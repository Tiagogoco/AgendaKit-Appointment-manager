import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { obtenerModelo } from '../api/cliente.js';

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

  return (
    <main className="pagina" style={estiloDelModelo(modelo)}>
      <h1>{modelo ? modelo.negocio.nombre : 'Reservar'}</h1>
      <p>
        {modelo
          ? (modelo.presentacion.mensajeBienvenida ?? 'Elige un servicio para empezar.')
          : 'Cargando el modelo del negocio…'}
      </p>
      <p className="nota">
        El flujo de reservación se construye con la cadena aPIM → aPSM → Renderer en las tareas
        B-03 a B-06.
      </p>
    </main>
  );
}

function estiloDelModelo(modelo) {
  if (!modelo) return undefined;
  return { '--color-primario': modelo.presentacion.colorPrimario };
}
