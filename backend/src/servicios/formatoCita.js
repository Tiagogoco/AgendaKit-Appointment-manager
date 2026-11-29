import { DateTime } from 'luxon';

const aIso = (instante, zona) =>
  DateTime.fromJSDate(instante, { zone: zona }).toISO({ suppressMilliseconds: true });

export function aCitaDelPanel(fila, modelo) {
  const zona = modelo.negocio.zonaHoraria;
  const empleado = modelo.empleados.find((e) => e.id === fila.empleado_id);
  return {
    id: fila.id,
    estado: fila.estado,
    inicio: aIso(fila.inicio, zona),
    fin: aIso(fila.fin, zona),
    servicio: { id: fila.servicio_id, nombre: fila.servicio_nombre },
    empleado: { id: fila.empleado_id, nombre: empleado?.nombre ?? fila.empleado_id },
    cliente: {
      nombre: fila.cliente_nombre,
      telefono: fila.cliente_telefono,
      email: fila.cliente_email,
    },
  };
}
