import { Router } from 'express';
import {
  cambiarEstadoDeCita,
  publicarModelo,
  verCitas,
  verModelo,
} from '../controladores/panel.js';
import { asincrono } from '../middleware/asincrono.js';

export const rutasPanel = Router();

rutasPanel.get('/citas', asincrono(verCitas));
rutasPanel.patch('/citas/:id', asincrono(cambiarEstadoDeCita));
rutasPanel.get('/modelo', asincrono(verModelo));
rutasPanel.put('/modelo', asincrono(publicarModelo));
