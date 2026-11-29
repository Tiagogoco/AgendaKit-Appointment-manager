import { Router } from 'express';
import { cambiarEstadoDeCita, verCitas } from '../controladores/panel.js';
import { asincrono } from '../middleware/asincrono.js';

export const rutasPanel = Router();

rutasPanel.get('/citas', asincrono(verCitas));
rutasPanel.patch('/citas/:id', asincrono(cambiarEstadoDeCita));
