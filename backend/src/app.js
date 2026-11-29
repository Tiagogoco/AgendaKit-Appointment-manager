import cors from 'cors';
import express from 'express';
import { manejadorDeErrores, noEncontrado } from './middleware/errores.js';
import { rutasApi } from './rutas/index.js';

export function crearApp({ reloj = () => new Date() } = {}) {
  const app = express();
  app.locals.reloj = reloj;

  app.use(cors());
  app.use(express.json());

  app.use('/api', rutasApi);

  app.use(noEncontrado);
  app.use(manejadorDeErrores);

  return app;
}
