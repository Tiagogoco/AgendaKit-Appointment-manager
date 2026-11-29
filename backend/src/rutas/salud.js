import { Router } from 'express';
import { obtenerSalud } from '../controladores/salud.js';

export const rutasSalud = Router();

rutasSalud.get('/salud', obtenerSalud);
