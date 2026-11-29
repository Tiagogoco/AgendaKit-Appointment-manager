// Foco itinerante (roving tabindex): un grupo de botones es una sola parada de Tab y las flechas
// mueven el foco dentro del grupo. Evita tener que pasar con Tab por cada día del mes.

/** tabIndex de cada fecha: 0 para la elegida (o la primera habilitada), -1 para las demás. */
export function indiceTab(fechas, elegida, habilitada = () => true) {
  const activa =
    fechas.includes(elegida) && habilitada(elegida) ? elegida : fechas.find(habilitada);
  return (fecha) => (fecha === activa ? 0 : -1);
}

/**
 * Maneja las flechas dentro de un contenedor. `pasos` dice cuánto avanza cada tecla
 * (por ejemplo, en un calendario ArrowDown avanza 7). Solo enfoca botones habilitados.
 * Si la flecha se sale del grupo, llama a `alSalir(1 | -1)` (el calendario cambia de mes).
 */
export function alPresionarTecla(evento, pasos, alSalir) {
  const paso = pasos[evento.key];
  if (paso === undefined) return;
  const botones = [...evento.currentTarget.querySelectorAll('button[data-itinerante]')];
  const actual = botones.indexOf(document.activeElement);
  if (actual === -1) return;
  evento.preventDefault();
  let destino = actual;
  if (paso === 'inicio') destino = botones.findIndex((b) => !b.disabled);
  else if (paso === 'fin') destino = botones.findLastIndex((b) => !b.disabled);
  else {
    do destino += paso;
    while (botones[destino]?.disabled);
  }
  if (botones[destino]) botones[destino].focus();
  else if (typeof paso === 'number') alSalir?.(Math.sign(paso));
}
