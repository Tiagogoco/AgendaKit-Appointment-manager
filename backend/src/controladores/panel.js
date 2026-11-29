import { panelCitas } from '../servicios/panelCitas.js';

export async function verCitas(req, res) {
  res.status(200).json(await panelCitas.verCitas(req.negocio, req.query));
}

export async function cambiarEstadoDeCita(req, res) {
  res.status(200).json(await panelCitas.cambiarEstadoDeCita(req.negocio, req.params.id, req.body));
}
