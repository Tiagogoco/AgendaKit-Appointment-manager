import { consultar } from '../db/pool.js';

const VIOLACION_DE_EXCLUSION = '23P01';

export function esViolacionDeExclusion(error) {
  return error?.code === VIOLACION_DE_EXCLUSION;
}

export async function citasActivasEntre(negocioId, desde, hasta) {
  const { rows } = await consultar(
    `SELECT empleado_id, inicio, fin, estado
       FROM citas
      WHERE negocio_id = $1
        AND estado IN ('pendiente', 'confirmada')
        AND inicio < $3
        AND fin > $2`,
    [negocioId, desde, hasta]
  );
  return rows.map((fila) => ({
    empleadoId: fila.empleado_id,
    inicio: fila.inicio,
    fin: fila.fin,
    estado: fila.estado,
  }));
}

export async function insertarCita(cita) {
  const { rows } = await consultar(
    `INSERT INTO citas (negocio_id, servicio_id, servicio_nombre, empleado_id, inicio, fin,
                        cliente_nombre, cliente_telefono, cliente_email)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, estado, inicio, fin`,
    [
      cita.negocioId,
      cita.servicioId,
      cita.servicioNombre,
      cita.empleadoId,
      cita.inicio,
      cita.fin,
      cita.cliente.nombre,
      cita.cliente.telefono,
      cita.cliente.email,
    ]
  );
  return rows[0];
}
