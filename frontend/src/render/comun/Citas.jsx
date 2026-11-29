import { accionesPermitidas } from '@agendakit/modelado/transformaciones/aPIMPanel.js';
import { useInteraccion } from '../interaccion.js';

const ESTADOS = {
  pendiente: { icono: '◷', texto: 'Pendiente' },
  confirmada: { icono: '✓', texto: 'Confirmada' },
  completada: { icono: '✔', texto: 'Atendida' },
  cancelada: { icono: '✕', texto: 'Cancelada' },
};

const TEXTOS_ACCION = {
  confirmar: 'Confirmar',
  completar: 'Marcar atendida',
  cancelar: 'Cancelar',
};

// El estado se comunica con texto e ícono, no solo con color (RNF-03).
export function EstadoCita({ estado }) {
  const { icono, texto } = ESTADOS[estado] ?? { icono: '?', texto: estado };
  return (
    <span className={`estado-cita estado-${estado}`}>
      <span aria-hidden="true">{icono}</span> {texto}
    </span>
  );
}

// Solo los botones de las transiciones permitidas en §8.1, dentro de las acciones del PIM.
export function AccionesRegistro({ registro, acciones, ancho = false }) {
  const { ejecutarAccion, procesando } = useInteraccion();
  const permitidas = accionesPermitidas(registro.estado).filter((a) => acciones.includes(a));
  if (!permitidas.length) return null;
  return (
    <div className="acciones-registro">
      {permitidas.map((accion) => (
        <button
          key={accion}
          type="button"
          className={`boton ${accion === 'cancelar' ? 'boton-secundario' : 'boton-primario'} ${ancho ? 'boton-ancho' : ''}`}
          disabled={procesando === registro.id}
          aria-label={`${TEXTOS_ACCION[accion]}: ${registro.cliente}, ${registro.hora}`}
          onClick={() => ejecutarAccion(accion, registro)}
        >
          {TEXTOS_ACCION[accion]}
        </button>
      ))}
    </div>
  );
}

export function valorColumna(registro, campo) {
  if (campo === 'estado') return <EstadoCita estado={registro.estado} />;
  if (campo === 'dia') return registro.diaTexto;
  return registro[campo];
}

export function SinCitas() {
  return (
    <p className="lista-vacia" role="status">
      No hay citas en este periodo.
    </p>
  );
}
