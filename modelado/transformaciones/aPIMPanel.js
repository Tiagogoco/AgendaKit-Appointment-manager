// PIM del panel del dueño (PROYECTO.md §5.1, CONTRATOS.md C3). Funciones puras, como aPIM.

/** Navegación del panel: citas, editor y la página pública del negocio (R10). */
export function aPIMNavegacion(negocio) {
  return {
    tipo: 'Navegacion',
    id: 'navegacion-panel',
    etiqueta: 'Secciones del panel',
    props: {
      items: [
        { etiqueta: 'Citas', ruta: '/panel' },
        { etiqueta: 'Editor', ruta: '/panel/editor' },
        { etiqueta: 'Mi página', ruta: `/n/${negocio.slug}` },
      ],
    },
    hijos: [],
  };
}
