import { resolve } from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { manejadorDeErrores, noEncontrado } from './middleware/errores.js';
import { rutasApi } from './rutas/index.js';

const NO_ES_API = /^(?!\/api(\/|$))/;
const TIENE_EXTENSION = /\.[a-z0-9]+$/i;

function servirFrontend(app, carpeta) {
  const indice = resolve(carpeta, 'index.html');
  app.use(
    express.static(carpeta, {
      index: false,
      setHeaders(respuesta, ruta) {
        const esActivoConHash = ruta.includes(`${resolve(carpeta, 'assets')}`);
        respuesta.setHeader(
          'Cache-Control',
          esActivoConHash ? 'public, max-age=31536000, immutable' : 'no-cache'
        );
      },
    })
  );
  app.get(NO_ES_API, (req, res, next) => {
    if (TIENE_EXTENSION.test(req.path)) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indice);
  });
}

export function crearApp({ reloj = () => new Date(), corsOrigenes, frontendCompilado } = {}) {
  const app = express();
  app.locals.reloj = reloj;

  app.use(helmet());
  app.use(corsOrigenes === undefined ? cors() : cors({ origin: corsOrigenes }));
  app.use(express.json());

  app.use('/api', rutasApi);

  if (frontendCompilado) servirFrontend(app, frontendCompilado);

  app.use(noEncontrado);
  app.use(manejadorDeErrores);

  return app;
}
