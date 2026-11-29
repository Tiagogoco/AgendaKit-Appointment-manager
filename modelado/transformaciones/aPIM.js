// T_PIM : ModeloNegocio → PIM_UI (PROYECTO.md §5.2, CONTRATOS.md C3).
// Función pura: no usa React, fetch ni APIs exclusivas de Node o del navegador.

const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
const MS_POR_DIA = 24 * 60 * 60 * 1000;
const MS_POR_HORA = 60 * 60 * 1000;
const NOMBRES_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const NOMBRES_MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const CUALQUIERA_DISPONIBLE = 'Cualquiera disponible';

function nodo(tipo, id, etiqueta, props, hijos = []) {
  return { tipo, id, etiqueta, props, hijos };
}

function formatearPrecio(precio) {
  return Number.isInteger(precio) ? `$${precio}` : `$${precio.toFixed(2)}`;
}

// Fecha "YYYY-MM-DD" del instante dado, vista desde la zona horaria del negocio.
function fechaEnZona(instante, zonaHoraria) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instante);
}

function sumarDias(fecha, dias) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia) + dias * MS_POR_DIA).toISOString().slice(0, 10);
}

// "2026-12-05" → "sábado 5 de diciembre", para mostrarlo en el resumen.
function fechaLarga(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const instante = new Date(Date.UTC(anio, mes - 1, dia));
  return `${NOMBRES_DIA[instante.getUTCDay()]} ${dia} de ${NOMBRES_MES[mes - 1]}`;
}

// RD-02: el horario de un empleado es el propio o, si está vacío, el general.
function horarioDe(empleado, modelo) {
  return empleado.horario?.length ? empleado.horario : modelo.horario;
}

function diasDe(bloques) {
  const dias = new Set(bloques.map((bloque) => bloque.dia));
  return DIAS.filter((dia) => dias.has(dia));
}

function resolverContexto(modelo, contexto) {
  const servicio = modelo.servicios.find((s) => s.id === contexto.servicioId) ?? null;
  const ofrecen = servicio ? modelo.empleados.filter((e) => e.servicios.includes(servicio.id)) : [];

  let empleado = null;
  let empleadoElegido = false;
  if (modelo.reglas.permitirElegirEmpleado && servicio) {
    if (contexto.empleadoId === null) {
      empleadoElegido = true;
    } else {
      empleado = ofrecen.find((e) => e.id === contexto.empleadoId) ?? null;
      empleadoElegido = empleado !== null;
    }
  }

  return { servicio, ofrecen, empleado, empleadoElegido, fecha: contexto.fecha ?? null };
}

function pasoServicio(modelo, elegido) {
  const opciones = modelo.servicios.map((s) => ({
    valor: s.id,
    titulo: s.nombre,
    detalle: `${s.duracionMin} min · ${formatearPrecio(s.precio)}`,
  }));
  return nodo(
    'Paso',
    'paso-servicio',
    'Servicio',
    { titulo: 'Servicio', completo: elegido.servicio !== null },
    [
      nodo('SeleccionUnica', 'seleccion-servicio', '¿Qué servicio quieres?', {
        campo: 'servicioId',
        obligatorio: true,
        opciones,
      }),
    ]
  );
}

function pasoEmpleado(elegido) {
  // C5: empleadoId null significa "cualquiera disponible".
  const opciones = [
    ...elegido.ofrecen.map((e) => ({ valor: e.id, titulo: e.nombre })),
    { valor: null, titulo: CUALQUIERA_DISPONIBLE },
  ];
  return nodo(
    'Paso',
    'paso-empleado',
    'Empleado',
    { titulo: 'Empleado', completo: elegido.empleadoElegido },
    [
      nodo('SeleccionUnica', 'seleccion-empleado', '¿Quién te atiende?', {
        campo: 'empleadoId',
        obligatorio: true,
        opciones,
      }),
    ]
  );
}

function diasHabiles(modelo, elegido) {
  if (elegido.empleado) return diasDe(horarioDe(elegido.empleado, modelo));
  if (elegido.ofrecen.length) {
    return diasDe(elegido.ofrecen.flatMap((e) => horarioDe(e, modelo)));
  }
  return diasDe(modelo.horario);
}

function pasoHorario(modelo, elegido, ahora) {
  const { zonaHoraria } = modelo.negocio;
  const { anticipacionMinHoras, diasMaxAdelanto } = modelo.reglas;
  const hoy = fechaEnZona(ahora, zonaHoraria);
  // RD-04 y RD-05: desde el primer día alcanzable con la anticipación mínima hasta hoy + diasMaxAdelanto.
  const min = fechaEnZona(
    new Date(ahora.getTime() + anticipacionMinHoras * MS_POR_HORA),
    zonaHoraria
  );
  const max = sumarDias(hoy, diasMaxAdelanto);

  return nodo('Paso', 'paso-horario', 'Horario', { titulo: 'Horario', completo: false }, [
    nodo('SeleccionFecha', 'seleccion-fecha', '¿Qué día?', {
      campo: 'fecha',
      min,
      max,
      diasHabiles: diasHabiles(modelo, elegido),
    }),
    nodo('SeleccionHorario', 'seleccion-horario', '¿A qué hora?', {
      campo: 'inicio',
      origen: 'api-disponibilidad',
    }),
  ]);
}

function pasoDatos() {
  return nodo('Paso', 'paso-datos', 'Tus datos', { titulo: 'Tus datos', completo: false }, [
    nodo('Formulario', 'formulario-datos', 'Tus datos', {}, [
      nodo('Campo', 'campo-nombre', 'Nombre', {
        campo: 'cliente.nombre',
        tipoDato: 'texto',
        obligatorio: true,
        max: 100,
      }),
      nodo('Campo', 'campo-telefono', 'Teléfono', {
        campo: 'cliente.telefono',
        tipoDato: 'telefono',
        obligatorio: true,
        max: 10,
      }),
      nodo('Campo', 'campo-email', 'Correo electrónico', {
        campo: 'cliente.email',
        tipoDato: 'email',
        obligatorio: false,
        max: 120,
      }),
    ]),
  ]);
}

function pasoConfirmar(modelo, elegido) {
  const items = [];
  if (elegido.servicio) items.push({ etiqueta: 'Servicio', valor: elegido.servicio.nombre });
  if (modelo.reglas.permitirElegirEmpleado && elegido.empleadoElegido) {
    items.push({
      etiqueta: 'Empleado',
      valor: elegido.empleado ? elegido.empleado.nombre : CUALQUIERA_DISPONIBLE,
    });
  }
  if (elegido.fecha) items.push({ etiqueta: 'Fecha', valor: fechaLarga(elegido.fecha) });

  return nodo('Paso', 'paso-confirmar', 'Confirmar', { titulo: 'Confirmar', completo: false }, [
    nodo('Resumen', 'resumen', 'Resumen de tu cita', { items }),
    nodo('Accion', 'accion-confirmar', 'Confirmar cita', {
      accion: 'confirmar-cita',
      prioridad: 'primaria',
    }),
  ]);
}

/**
 * Transforma un modelo de negocio válido (C1) en el árbol PIM del flujo de reservación (C3).
 *
 * @param {object} modelo Modelo de negocio ya validado.
 * @param {{ servicioId?: string, empleadoId?: string | null, fecha?: string }} [contexto]
 *   Elecciones actuales del usuario. `empleadoId: null` es "cualquiera disponible".
 * @param {{ ahora?: Date }} [opciones] Instante de referencia para calcular el rango de fechas.
 *   Por omisión, la hora actual; las pruebas lo fijan para que el resultado sea determinista.
 * @returns {object} Nodo raíz `Flujo` "Reservar".
 */
export function aPIM(modelo, contexto = {}, { ahora = new Date() } = {}) {
  const elegido = resolverContexto(modelo, contexto);

  const pasos = [pasoServicio(modelo, elegido)];
  if (modelo.reglas.permitirElegirEmpleado) pasos.push(pasoEmpleado(elegido));
  pasos.push(pasoHorario(modelo, elegido, ahora), pasoDatos(), pasoConfirmar(modelo, elegido));

  return nodo('Flujo', 'flujo-reservar', 'Reservar', { titulo: 'Reservar' }, [
    ...pasos,
    nodo('Mensaje', 'mensaje-exito', 'Cita registrada', {
      nivel: 'exito',
      texto: 'Tu cita quedó registrada.',
    }),
  ]);
}
