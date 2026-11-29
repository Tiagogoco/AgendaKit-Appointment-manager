import { Router } from 'express';
import { rutasSalud } from './salud.js';

export const rutasApi = Router();

rutasApi.use(rutasSalud);
