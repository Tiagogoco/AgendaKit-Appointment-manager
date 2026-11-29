import { crearApp } from './app.js';
import { config } from './config/index.js';

crearApp().listen(config.puerto, () => {
  console.log(`API de AgendaKit en http://localhost:${config.puerto}/api`);
});
