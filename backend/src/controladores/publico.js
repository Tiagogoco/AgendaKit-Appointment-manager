import { consultarDisponibilidad, crearCita, obtenerModelo } from '../servicios/reservas.js';

export async function verModelo(req, res) {
  res.status(200).json(await obtenerModelo(req.params.slug));
}

export async function verDisponibilidad(req, res) {
  res
    .status(200)
    .json(await consultarDisponibilidad(req.params.slug, req.query, req.app.locals.reloj()));
}

export async function registrarCita(req, res) {
  res.status(201).json(await crearCita(req.params.slug, req.body, req.app.locals.reloj()));
}
