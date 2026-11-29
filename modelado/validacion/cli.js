import { readFileSync } from 'node:fs';
import { validarModelo } from './validarModelo.js';

const archivo = process.argv[2];

if (!archivo) {
  console.error('Uso: npm run validar -- <archivo.json>');
  process.exit(2);
}

let modelo;
try {
  modelo = JSON.parse(readFileSync(archivo, 'utf8'));
} catch (e) {
  console.error(`No se pudo leer "${archivo}" como JSON: ${e.message}`);
  process.exit(2);
}

const { valido, errores } = validarModelo(modelo);

if (valido) {
  console.log(`✔ ${archivo}: el modelo es válido.`);
} else {
  console.error(`✖ ${archivo}: ${errores.length} error${errores.length === 1 ? '' : 'es'}\n`);
  for (const { ruta, regla, mensaje } of errores) {
    console.error(`  [${regla}] ${ruta}\n    ${mensaje}\n`);
  }
  process.exit(1);
}
