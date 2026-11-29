import { Router } from 'express';
import { registrarCita, verDisponibilidad, verModelo } from '../controladores/publico.js';
import { asincrono } from '../middleware/asincrono.js';

export const rutasPublico = Router();

rutasPublico.get('/n/:slug/modelo', asincrono(verModelo));
rutasPublico.get('/n/:slug/disponibilidad', asincrono(verDisponibilidad));
rutasPublico.post('/n/:slug/citas', asincrono(registrarCita));
