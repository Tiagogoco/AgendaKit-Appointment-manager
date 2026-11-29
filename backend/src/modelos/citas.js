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

const COLUMNAS_DE_CITA = `id, servicio_id, servicio_nombre, empleado_id, inicio, fin,
  cliente_nombre, cliente_telefono, cliente_email, estado`;

export async function listarDelNegocio(negocioId, desde, hasta) {
  const { rows } = await consultar(
    `SELECT ${COLUMNAS_DE_CITA}
       FROM citas
      WHERE negocio_id = $1 AND inicio >= $2 AND inicio < $3
      ORDER BY inicio, id`,
    [negocioId, desde, hasta]
  );
  return rows;
}

export async function buscarDelNegocio(id, negocioId) {
  const { rows } = await consultar(
    `SELECT ${COLUMNAS_DE_CITA} FROM citas WHERE id = $1 AND negocio_id = $2`,
    [id, negocioId]
  );
  return rows[0] ?? null;
}

export async function cambiarEstado(id, negocioId, estadoActual, estadoNuevo) {
  const { rows } = await consultar(
    `UPDATE citas SET estado = $4
      WHERE id = $1 AND negocio_id = $2 AND estado = $3
      RETURNING ${COLUMNAS_DE_CITA}`,
    [id, negocioId, estadoActual, estadoNuevo]
  );
  return rows[0] ?? null;
}
