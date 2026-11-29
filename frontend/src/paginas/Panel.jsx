import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACCIONES_CITA,
  aPIMCitas,
  aPIMConfirmacionCancelar,
} from '@agendakit/modelado/transformaciones/aPIMPanel.js';
import { aPSM } from '@agendakit/modelado/transformaciones/aPSM.js';
import { cambiarEstadoCita, obtenerCitas } from '../api/cliente.js';
import { usePlataforma } from '../hooks/usePlataforma.js';
import { hoyEnZona, rangoTexto, registroDeCita, semanaDe } from '../panel/citas.js';
import { AvisoGeneral } from '../render/comun/AvisoGeneral.jsx';
import { RendererRaiz } from '../render/Renderer.jsx';
import { sumarDias } from '../render/flujo.js';
import { catalogoMovil } from '../render/movil/index.js';
import { catalogoWeb } from '../render/web/index.js';

const CATALOGOS = { web: catalogoWeb, movil: catalogoMovil };
const PASADO = {
  confirmada: 'confirmada',
  completada: 'marcada como atendida',
  cancelada: 'cancelada',
};

// B-09: citas del día o de la semana, con las acciones de §8.1 (R9–R12).
export function Panel() {
  const plataforma = usePlataforma();
  const [vista, setVista] = useState('dia');
  const [fecha, setFecha] = useState(() => hoyEnZona());
  const [citas, setCitas] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [procesando, setProcesando] = useState(null);
  const [confirmando, setConfirmando] = useState(null);

  const dias = useMemo(() => semanaDe(fecha), [fecha]);
  const desde = vista === 'dia' ? fecha : dias[0];
  const hasta = vista === 'dia' ? fecha : dias[6];

  const cargar = useCallback(async () => {
    try {
      const respuesta = await obtenerCitas({ desde, hasta });
      setCitas(respuesta.citas);
      setError(null);
    } catch (fallo) {
      setError(fallo.mensaje);
    }
  }, [desde, hasta]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarEstado = useCallback(
    async (registro, accion) => {
      setProcesando(registro.id);
      setAviso(null);
      try {
        const actualizada = await cambiarEstadoCita(registro.id, ACCIONES_CITA[accion]);
        setCitas((anteriores) =>
          anteriores.map((c) => (c.id === actualizada.id ? { ...c, ...actualizada } : c))
        );
        setAviso({
          nivel: 'exito',
          texto: `La cita de ${registro.cliente} (${registro.hora}) quedó ${PASADO[actualizada.estado]}.`,
        });
      } catch (fallo) {
        setAviso({ nivel: 'error', texto: fallo.mensaje });
        cargar();
      } finally {
        setProcesando(null);
        setConfirmando(null);
      }
    },
    [cargar]
  );

  // Cancelar es destructivo: primero se pide confirmación (R11). Las demás acciones van directo.
  const ejecutarAccion = useCallback(
    (accion, registro) => {
      if (accion === 'volver') return setConfirmando(null);
      if (accion === 'cancelar' && !registro) return cambiarEstado(confirmando, 'cancelar');
      if (accion === 'cancelar') return setConfirmando(registro);
      return cambiarEstado(registro, accion);
    },
    [cambiarEstado, confirmando]
  );

  const registros = useMemo(() => (citas ?? []).map(registroDeCita), [citas]);
  const lista = useMemo(() => aPSM(aPIMCitas({ vista }), plataforma), [vista, plataforma]);
  const confirmacion = useMemo(
    () => (confirmando ? aPSM(aPIMConfirmacionCancelar(confirmando.cita), plataforma) : null),
    [confirmando, plataforma]
  );
  const [diaElegido, setDiaElegido] = useState(fecha);
  useEffect(() => setDiaElegido(fecha), [fecha]);

  const interaccion = {
    registros,
    dias,
    diaElegido,
    elegirDia: setDiaElegido,
    ejecutarAccion,
    procesando,
  };
  const catalogo = CATALOGOS[plataforma];
  const salto = vista === 'dia' ? 1 : 7;

  return (
    <section aria-labelledby="panel-titulo">
      <h1 id="panel-titulo">Citas</h1>

      <div className="panel-controles">
        <div className="segmentado" role="group" aria-label="Vista">
          {[
            ['dia', 'Día'],
            ['semana', 'Semana'],
          ].map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={vista === valor}
              onClick={() => setVista(valor)}
            >
              {texto}
            </button>
          ))}
        </div>
        <div className="panel-fecha">
          <button
            type="button"
            className="boton boton-secundario"
            aria-label={vista === 'dia' ? 'Día anterior' : 'Semana anterior'}
            onClick={() => setFecha((f) => sumarDias(f, -salto))}
          >
            ‹
          </button>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => setFecha(hoyEnZona())}
          >
            Hoy
          </button>
          <button
            type="button"
            className="boton boton-secundario"
            aria-label={vista === 'dia' ? 'Día siguiente' : 'Semana siguiente'}
            onClick={() => setFecha((f) => sumarDias(f, salto))}
          >
            ›
          </button>
        </div>
      </div>
      <p className="panel-rango" aria-live="polite">
        {rangoTexto(vista, fecha)}
      </p>

      <AvisoGeneral aviso={aviso} />
      {error ? <AvisoGeneral aviso={{ nivel: 'error', texto: error }} /> : null}

      {citas === null && !error ? (
        <p role="status">Cargando citas…</p>
      ) : (
        <RendererRaiz nodo={lista} catalogo={catalogo} interaccion={interaccion} />
      )}

      {confirmacion ? (
        <RendererRaiz nodo={confirmacion} catalogo={catalogo} interaccion={interaccion} />
      ) : null}
    </section>
  );
}
