import { autenticacion } from '../servicios/autenticacion.js';

export async function iniciarSesion(req, res) {
  res.status(200).json(await autenticacion.iniciarSesion(req.body));
}
