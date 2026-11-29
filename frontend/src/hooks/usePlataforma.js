import { useEffect, useState } from 'react';

// PROYECTO.md §6: la plataforma se decide por el contexto de uso; menos de 768 px es móvil.
export const CONSULTA_MOVIL = '(max-width: 767.98px)';

function plataformaActual() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'web';
  return window.matchMedia(CONSULTA_MOVIL).matches ? 'movil' : 'web';
}

/**
 * Devuelve "movil" o "web" según el ancho de la ventana y se actualiza al cambiar de tamaño.
 * Con `forzada` ("web" | "movil") devuelve siempre esa (la vista previa doble del editor, B-10).
 */
export function usePlataforma(forzada) {
  const [plataforma, setPlataforma] = useState(plataformaActual);

  useEffect(() => {
    if (forzada || !window.matchMedia) return undefined;
    const consulta = window.matchMedia(CONSULTA_MOVIL);
    const alCambiar = () => setPlataforma(consulta.matches ? 'movil' : 'web');
    alCambiar();
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, [forzada]);

  return forzada ?? plataforma;
}
