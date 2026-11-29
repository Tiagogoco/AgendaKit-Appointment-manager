import { Router } from 'express';
import { rutasPublico } from './publico.js';
import { rutasSalud } from './salud.js';

export const rutasApi = Router();

rutasApi.use(rutasSalud);
rutasApi.use(rutasPublico);
