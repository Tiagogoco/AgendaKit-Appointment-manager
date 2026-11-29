import { Router } from 'express';
import { autenticar } from '../middleware/auth.js';
import { rutasAuth } from './auth.js';
import { rutasPanel } from './panel.js';
import { rutasPublico } from './publico.js';
import { rutasSalud } from './salud.js';

export const rutasApi = Router();

rutasApi.use(rutasSalud);
rutasApi.use(rutasAuth);
rutasApi.use(rutasPublico);
rutasApi.use('/panel', autenticar, rutasPanel);
