// Ajusta el color primario del modelo para que se lea sobre el tema oscuro (RNF-03, contraste AA).
// El color sigue viniendo del modelo (PV-08): solo se aclara lo necesario para llegar a 3:1,
// que es el mínimo de WCAG para componentes de interfaz.

export const FONDO_TEMA = '#1c1c1f';
const CLARO = '#fafafa';
const OSCURO = '#18181b';

function aRgb(hex) {
  const limpio = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(limpio.slice(i, i + 2), 16));
}

function aHex(rgb) {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

export function luminancia(hex) {
  const [r, g, b] = aRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a, b) {
  const [mayor, menor] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (mayor + 0.05) / (menor + 0.05);
}

function mezclar(hex, conHex, t) {
  const a = aRgb(hex);
  const b = aRgb(conHex);
  return aHex(a.map((c, i) => c + (b[i] - c) * t));
}

/**
 * Devuelve { primario, texto }: el color del modelo aclarado hasta tener 3:1 contra el fondo,
 * y el color de texto (claro u oscuro) que mejor se lee encima de él.
 */
export function acentoLegible(hex, fondo = FONDO_TEMA) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex ?? '')) return { primario: '#e4e4e7', texto: OSCURO };
  let primario = hex.toLowerCase();
  for (let t = 0.05; contraste(primario, fondo) < 3 && t <= 1; t += 0.05) {
    primario = mezclar(hex, CLARO, t);
  }
  const texto = contraste(primario, OSCURO) >= contraste(primario, CLARO) ? OSCURO : CLARO;
  return { primario, texto };
}

/** Variables CSS para aplicar el color de un modelo a un contenedor. */
export function estiloDeColor(hex) {
  const { primario, texto } = acentoLegible(hex);
  return { '--color-primario': primario, '--color-primario-texto': texto };
}
