import { panelCitas } from '../servicios/panelCitas.js';
import { panelModelo } from '../servicios/panelModelo.js';

export async function verCitas(req, res) {
  res.status(200).json(await panelCitas.verCitas(req.negocio, req.query));
}

export async function cambiarEstadoDeCita(req, res) {
  res.status(200).json(await panelCitas.cambiarEstadoDeCita(req.negocio, req.params.id, req.body));
}

export async function verModelo(req, res) {
  res.status(200).json(panelModelo.verModelo(req.negocio));
}

export async function publicarModelo(req, res) {
  res.status(200).json(await panelModelo.publicarModelo(req.negocio, req.body));
}
