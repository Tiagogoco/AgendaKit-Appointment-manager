// T_Web : PIM_UI → PSM_Web (PROYECTO.md §6, CONTRATOS.md C4).
// Las reglas viven en un registro por plataforma: una función por tipo de interactor.

import { reglasWeb } from './reglas/web.js';

const REGISTRO = {
  web: reglasWeb,
};

/**
 * Aplica las reglas de una plataforma a un árbol PIM.
 *
 * @param {object} nodoPIM Nodo raíz producido por `aPIM`.
 * @param {string} plataforma Nombre de la plataforma ("web").
 * @param {Record<string, Function>} [reglas] Registro de reglas a usar; por omisión, el de la plataforma.
 * @returns {object} Árbol de nodos PSM (C4).
 */
export function aPSM(nodoPIM, plataforma, reglas = REGISTRO[plataforma]) {
  if (!reglas) throw new Error(`Plataforma desconocida: ${plataforma}`);

  const transformar = (nodo) => {
    const regla = reglas[nodo.tipo];
    if (!regla) throw new Error(`Sin regla ${plataforma} para ${nodo.tipo}`);
    return regla(nodo, transformar);
  };

  return transformar(nodoPIM);
}
