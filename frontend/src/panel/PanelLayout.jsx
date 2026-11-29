import { useEffect, useMemo } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { aPIMNavegacion } from '@agendakit/modelado/transformaciones/aPIMPanel.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { EVENTO_SESION_CERRADA, cerrarSesion, leerNegocio, leerToken } from '../api/cliente.js';
import { usePlataforma } from '../hooks/usePlataforma.js';
import { RendererRaiz } from '../render/Renderer.jsx';
import { catalogoMovil } from '../render/movil/index.js';
import { catalogoWeb } from '../render/web/index.js';
import './panel.css';

const CATALOGOS = { web: catalogoWeb, movil: catalogoMovil };

// Ruta protegida (B-08): sin token, al login; recordando a dónde quería ir.
export function RutaProtegida({ children }) {
  const ubicacion = useLocation();
  if (!leerToken()) {
    return <Navigate to="/panel/login" replace state={{ desde: ubicacion.pathname }} />;
  }
  return children;
}

// Layout del panel: la Navegacion (R10) sale de un PIM y pasa por el mismo aPSM que la reservación.
export function PanelLayout() {
  const navegar = useNavigate();
  const plataforma = usePlataforma();
  const negocio = leerNegocio() ?? { slug: 'barberia-el-filo', nombre: 'Tu negocio' };

  // Ante un 401 la API borra el token y avisa: se cierra la sesión y se manda al login.
  useEffect(() => {
    const alCerrar = () =>
      navegar('/panel/login', { replace: true, state: { motivo: 'sesion-cerrada' } });
    window.addEventListener(EVENTO_SESION_CERRADA, alCerrar);
    return () => window.removeEventListener(EVENTO_SESION_CERRADA, alCerrar);
  }, [navegar]);

  const { slug, nombre } = negocio;
  const navegacion = useMemo(
    () => aPSM(aPIMNavegacion({ slug, nombre }), plataforma),
    [slug, nombre, plataforma]
  );

  function salir() {
    cerrarSesion();
    navegar('/panel/login', { replace: true });
  }

  const barra = (
    <RendererRaiz nodo={navegacion} catalogo={CATALOGOS[plataforma]} interaccion={{}} />
  );

  return (
    <div className="panel" data-plataforma={plataforma}>
      {plataforma === 'web' ? barra : null}
      <main className="panel-contenido">
        <header className="panel-cabecera">
          <p>{negocio.nombre}</p>
          <button type="button" className="boton boton-secundario" onClick={salir}>
            Cerrar sesión
          </button>
        </header>
        <Outlet />
      </main>
      {plataforma === 'movil' ? barra : null}
    </div>
  );
}
