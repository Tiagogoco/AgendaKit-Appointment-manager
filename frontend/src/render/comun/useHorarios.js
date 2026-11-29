import { useEffect, useState } from 'react';
import { useInteraccion } from '../interaccion.js';

/** Consulta la disponibilidad (origen "api-disponibilidad") cuando cambian servicio, empleado o fecha. */
export function useHorarios() {
  const { valores, cargarHorarios, recargaHorarios = 0 } = useInteraccion();
  const { servicioId, empleadoId, fecha } = valores;
  const [estado, setEstado] = useState({ clave: null, horarios: [], error: null });
  // recargaHorarios obliga a volver a consultar (por ejemplo, después de un 409 HORARIO_OCUPADO).
  const clave =
    servicioId && fecha ? `${servicioId}|${empleadoId ?? ''}|${fecha}|${recargaHorarios}` : null;

  useEffect(() => {
    if (!clave) return undefined;
    let vigente = true;
    cargarHorarios({ servicioId, empleadoId: empleadoId ?? null, fecha })
      .then(
        (respuesta) => vigente && setEstado({ clave, horarios: respuesta.horarios, error: null })
      )
      .catch((error) => vigente && setEstado({ clave, horarios: [], error }));
    return () => {
      vigente = false;
    };
  }, [clave, cargarHorarios, servicioId, empleadoId, fecha]);

  if (!clave) return { estado: 'sin-fecha', horarios: [] };
  if (estado.clave !== clave) return { estado: 'cargando', horarios: [] };
  if (estado.error) return { estado: 'error', horarios: [], error: estado.error };
  return { estado: estado.horarios.length ? 'listo' : 'vacio', horarios: estado.horarios };
}
