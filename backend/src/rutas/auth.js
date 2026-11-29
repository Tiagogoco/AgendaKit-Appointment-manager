import { Router } from 'express';
import { iniciarSesion } from '../controladores/auth.js';
import { asincrono } from '../middleware/asincrono.js';

export const rutasAuth = Router();

rutasAuth.post('/auth/login', asincrono(iniciarSesion));
