import { crearApp } from './app.js';
import { config, problemasDeConfiguracion } from './config/index.js';

if (config.esProduccion) {
  const problemas = problemasDeConfiguracion();
  if (problemas.length > 0) {
    console.error('La configuración de producción no es válida:');
    for (const problema of problemas) console.error(`  - ${problema}`);
    process.exit(1);
  }
}

const sirveFrontend = config.existeFrontendCompilado();
if (config.esProduccion && !sirveFrontend) {
  console.warn(
    'No se encontró el frontend compilado (frontend/dist/index.html): solo se atiende la API. ' +
      'Compílalo con "npm run build" o define FRONTEND_DIST.'
  );
}

const app = crearApp({
  corsOrigenes: config.corsOrigenes,
  frontendCompilado: sirveFrontend ? config.frontendCompilado : undefined,
});

app.listen(config.puerto, () => {
  console.log(`AgendaKit en http://localhost:${config.puerto} (${config.entorno})`);
  console.log(`  API: /api${sirveFrontend ? ' · frontend servido desde el mismo servicio' : ''}`);
});
