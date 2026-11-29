import { validarModelo } from '@agendakit/modelado/validacion/validarModelo.js';

const modeloBarberia = {
  metamodelo: 'agendakit/1.0',
  negocio: {
    id: 'barberia-el-filo',
    nombre: 'Barbería El Filo',
    tipo: 'barberia',
    zonaHoraria: 'America/Mexico_City',
    telefono: '2221234567',
  },
  horario: [
    { dia: 'mar', inicio: '10:00', fin: '20:00' },
    { dia: 'mie', inicio: '10:00', fin: '20:00' },
    { dia: 'jue', inicio: '10:00', fin: '20:00' },
    { dia: 'vie', inicio: '10:00', fin: '21:00' },
    { dia: 'sab', inicio: '09:00', fin: '18:00' },
  ],
  servicios: [
    { id: 'corte', nombre: 'Corte clásico', duracionMin: 30, precio: 150 },
    { id: 'barba', nombre: 'Arreglo de barba', duracionMin: 15, precio: 80 },
    { id: 'completo', nombre: 'Corte + barba', duracionMin: 45, precio: 210 },
  ],
  empleados: [
    { id: 'luis', nombre: 'Luis', servicios: ['corte', 'barba', 'completo'], horario: [] },
    {
      id: 'ana',
      nombre: 'Ana',
      servicios: ['corte'],
      horario: [{ dia: 'sab', inicio: '09:00', fin: '14:00' }],
    },
  ],
  reglas: {
    anticipacionMinHoras: 2,
    diasMaxAdelanto: 30,
    intervaloMin: 15,
    permitirElegirEmpleado: true,
  },
  presentacion: {
    colorPrimario: '#1F2937',
    mensajeBienvenida: 'Agenda tu corte en menos de un minuto.',
  },
};

const modelos = { 'barberia-el-filo': structuredClone(modeloBarberia) };
let versionModelo = 1;
let actualizadoEn = '2026-11-28T12:00:00-06:00';

function error(estado, codigo, mensaje, detalles = null) {
  return { estado, cuerpo: { error: { codigo, mensaje, detalles } } };
}

// Horarios que ofrece el mock cada día. El de HORA_SIEMPRE_OCUPADA aparece libre pero al reservarlo
// responde 409, para probar a mano el caso de PROYECTO.md §8.2 ("el horario se ocupó mientras el
// cliente llenaba sus datos"). Las citas creadas quedan ocupadas en memoria hasta recargar la página.
const TOKEN_MOCK = 'token-de-prueba';
const HORAS_MOCK = ['10:00', '10:15', '11:00', '12:30'];
const HORA_SIEMPRE_OCUPADA = '11:00';
const ocupados = new Set();
let ultimoId = 41;

// Citas de ejemplo en la semana actual (lunes a domingo, hora de Ciudad de México), como el
// seed de A-05. Se generan la primera vez que se piden y viven en memoria hasta recargar.
const TRANSICIONES = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['completada', 'cancelada'],
  completada: [],
  cancelada: [],
};
const CITAS_EJEMPLO = [
  [1, '10:00', 'corte', 'luis', 'Mario López', 'completada'],
  [1, '12:30', 'barba', 'luis', 'Jorge Ruiz', 'cancelada'],
  [2, '11:00', 'completo', 'luis', 'Pedro Sánchez', 'confirmada'],
  [3, '10:00', 'corte', 'luis', 'Raúl Méndez', 'pendiente'],
  [3, '17:15', 'barba', 'luis', 'Iván Cruz', 'confirmada'],
  [4, '16:00', 'corte', 'luis', 'Diego Torres', 'pendiente'],
  [5, '09:30', 'corte', 'ana', 'Sofía Herrera', 'pendiente'],
  [5, '11:00', 'corte', 'ana', 'Carlos Vega', 'confirmada'],
  [5, '15:00', 'completo', 'luis', 'Andrés Ortiz', 'pendiente'],
];
let citasMock = null;

function hoyEnMexico() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
}

function citasDelMock() {
  if (citasMock) return citasMock;
  const hoy = hoyEnMexico();
  const [anio, mes, dia] = hoy.split('-').map(Number);
  const base = new Date(Date.UTC(anio, mes - 1, dia));
  const lunes = new Date(base.getTime() - ((base.getUTCDay() + 6) % 7) * 86400000);
  citasMock = CITAS_EJEMPLO.map(([desfase, hora, servicioId, empleadoId, nombre, estado], i) => {
    const fecha = new Date(lunes.getTime() + desfase * 86400000).toISOString().slice(0, 10);
    const inicio = `${fecha}T${hora}:00-06:00`;
    const servicio = modeloBarberia.servicios.find((s) => s.id === servicioId);
    const empleado = modeloBarberia.empleados.find((e) => e.id === empleadoId);
    if (estado === 'pendiente' || estado === 'confirmada') ocupados.add(`${empleadoId}|${inicio}`);
    return {
      id: 30 + i,
      estado,
      inicio,
      fin: sumarMinutos(inicio, servicio.duracionMin),
      servicio: { id: servicio.id, nombre: servicio.nombre },
      empleado: { id: empleado.id, nombre: empleado.nombre },
      cliente: { nombre, telefono: `22211${String(10000 + i * 37).slice(-5)}`, email: null },
    };
  });
  return citasMock;
}

function empleadosQueOfrecen(modelo, servicioId, empleadoId) {
  return modelo.empleados
    .filter((e) => e.servicios.includes(servicioId))
    .filter((e) => !empleadoId || e.id === empleadoId)
    .map((e) => e.id);
}

// Mismas reglas que A-08. Un correo que termina en ".invalido" pasa la validación del navegador
// pero el mock lo rechaza, para probar a mano el manejo de 422 DATOS_INVALIDOS.
function erroresDeCliente(cliente) {
  const detalles = [];
  const nombre = (cliente.nombre ?? '').trim();
  if (!nombre || nombre.length > 100) {
    detalles.push({
      campo: 'cliente.nombre',
      mensaje: 'Escribe tu nombre (máximo 100 caracteres).',
    });
  }
  if (!/^\d{10}$/.test(cliente.telefono ?? '')) {
    detalles.push({ campo: 'cliente.telefono', mensaje: 'El teléfono debe tener 10 dígitos.' });
  }
  if (
    cliente.email &&
    (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email) || cliente.email.endsWith('.invalido'))
  ) {
    detalles.push({
      campo: 'cliente.email',
      mensaje: 'Ese correo no es válido. Revísalo o déjalo vacío.',
    });
  }
  return detalles;
}

function sumarMinutos(inicioIso, minutos) {
  const [hora, minuto] = inicioIso.slice(11, 16).split(':').map(Number);
  const total = hora * 60 + minuto + minutos;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${inicioIso.slice(0, 11)}${hh}:${mm}${inicioIso.slice(16)}`;
}

function slugDe(ruta) {
  return ruta.match(/^\/n\/([^/?]+)/)?.[1];
}

export function responderMock(ruta, opciones = {}, token = null) {
  const metodo = (opciones.method ?? 'GET').toUpperCase();
  const [camino, consulta] = ruta.split('?');
  const parametros = new URLSearchParams(consulta ?? '');

  if (metodo === 'GET' && camino === '/salud') {
    return { estado: 200, cuerpo: { ok: true } };
  }

  if (metodo === 'POST' && camino === '/auth/login') {
    const { email, password } = opciones.body ? JSON.parse(opciones.body) : {};
    // Mismo usuario de prueba que el seed de A-05 (README).
    if (email?.trim().toLowerCase() !== 'dueno@elfilo.mx' || password !== 'demo1234') {
      return error(401, 'CREDENCIALES_INVALIDAS', 'El correo o la contraseña no son correctos.');
    }
    return {
      estado: 200,
      cuerpo: {
        token: TOKEN_MOCK,
        negocio: { slug: 'barberia-el-filo', nombre: 'Barbería El Filo' },
      },
    };
  }

  // C5: las rutas /panel exigen el token. Con otro token (o sin él) responde 401 NO_AUTORIZADO.
  if (camino.startsWith('/panel') && token !== TOKEN_MOCK) {
    return error(401, 'NO_AUTORIZADO', 'Tu sesión terminó. Vuelve a entrar.');
  }

  if (metodo === 'GET' && /^\/n\/[^/]+\/modelo$/.test(camino)) {
    const modelo = modelos[slugDe(camino)];
    if (!modelo) {
      return error(404, 'NEGOCIO_NO_ENCONTRADO', 'No existe un negocio con esa dirección.');
    }
    return { estado: 200, cuerpo: structuredClone(modelo) };
  }

  if (metodo === 'GET' && /^\/n\/[^/]+\/disponibilidad$/.test(camino)) {
    const modelo = modelos[slugDe(camino)];
    if (!modelo)
      return error(404, 'NEGOCIO_NO_ENCONTRADO', 'No existe un negocio con esa dirección.');
    const fecha = parametros.get('fecha');
    const servicio = parametros.get('servicio');
    if (!fecha || !servicio) {
      return error(422, 'PARAMETROS_INVALIDOS', 'Faltan los parámetros servicio y fecha.');
    }
    const empleados = empleadosQueOfrecen(modelo, servicio, parametros.get('empleado'));
    const horarios = HORAS_MOCK.map((hora) => {
      const inicio = `${fecha}T${hora}:00-06:00`;
      return { inicio, empleados: empleados.filter((e) => !ocupados.has(`${e}|${inicio}`)) };
    }).filter((horario) => horario.empleados.length);
    return { estado: 200, cuerpo: { fecha, servicio, horarios } };
  }

  if (metodo === 'POST' && /^\/n\/[^/]+\/citas$/.test(camino)) {
    const modelo = modelos[slugDe(camino)];
    if (!modelo)
      return error(404, 'NEGOCIO_NO_ENCONTRADO', 'No existe un negocio con esa dirección.');
    const cita = opciones.body ? JSON.parse(opciones.body) : {};
    const detalles = erroresDeCliente(cita.cliente ?? {});
    if (detalles.length) {
      return error(422, 'DATOS_INVALIDOS', 'Revisa los datos marcados.', detalles);
    }
    const servicio = modelo.servicios.find((s) => s.id === cita.servicioId);
    const libres = empleadosQueOfrecen(modelo, cita.servicioId, cita.empleadoId).filter(
      (e) => !ocupados.has(`${e}|${cita.inicio}`)
    );
    if (!servicio || cita.inicio?.slice(11, 16) === HORA_SIEMPRE_OCUPADA || !libres.length) {
      return error(
        409,
        'HORARIO_OCUPADO',
        'Ese horario acaba de ocuparse. Elige otro; tus datos se guardaron.'
      );
    }
    const empleado = modelo.empleados.find((e) => e.id === libres[0]);
    ocupados.add(`${empleado.id}|${cita.inicio}`);
    const creada = {
      id: ++ultimoId,
      estado: 'pendiente',
      inicio: cita.inicio,
      fin: sumarMinutos(cita.inicio, servicio.duracionMin),
      servicio: { id: servicio.id, nombre: servicio.nombre },
      empleado: { id: empleado.id, nombre: empleado.nombre },
    };
    citasDelMock().push({ ...creada, cliente: cita.cliente });
    return { estado: 201, cuerpo: creada };
  }

  if (metodo === 'GET' && camino === '/panel/citas') {
    const desde = parametros.get('desde') ?? '0000-00-00';
    const hasta = parametros.get('hasta') ?? '9999-99-99';
    const citas = citasDelMock()
      .filter((c) => c.inicio.slice(0, 10) >= desde && c.inicio.slice(0, 10) <= hasta)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
    return { estado: 200, cuerpo: { citas } };
  }

  if (metodo === 'PATCH' && /^\/panel\/citas\/\d+$/.test(camino)) {
    const id = Number(camino.split('/').pop());
    const cita = citasDelMock().find((c) => c.id === id);
    if (!cita) return error(404, 'CITA_NO_ENCONTRADA', 'Esa cita ya no existe.');
    const { estado } = opciones.body ? JSON.parse(opciones.body) : {};
    if (!TRANSICIONES[cita.estado]?.includes(estado)) {
      return error(
        409,
        'TRANSICION_INVALIDA',
        `Una cita ${cita.estado} no puede pasar a ${estado ?? 'ese estado'}.`
      );
    }
    cita.estado = estado;
    if (estado === 'cancelada') ocupados.delete(`${cita.empleado.id}|${cita.inicio}`);
    return { estado: 200, cuerpo: { ...cita } };
  }

  if (metodo === 'GET' && camino === '/panel/modelo') {
    return {
      estado: 200,
      cuerpo: {
        modelo: structuredClone(modelos['barberia-el-filo']),
        version: versionModelo,
        actualizadoEn,
      },
    };
  }

  // A-11: valida con el mismo validarModelo, bloqueo optimista por versión y slug inmutable.
  if (metodo === 'PUT' && camino === '/panel/modelo') {
    const { modelo, version } = opciones.body ? JSON.parse(opciones.body) : {};
    if (version !== versionModelo) {
      return error(
        409,
        'VERSION_DESACTUALIZADA',
        'Alguien publicó otra versión del modelo mientras editabas. Recarga para ver la última.'
      );
    }
    const resultado = validarModelo(modelo);
    if (!resultado.valido) {
      return error(
        422,
        'MODELO_INVALIDO',
        'El modelo tiene errores. Corrígelos antes de publicar.',
        resultado.errores
      );
    }
    if (modelo.negocio.id !== 'barberia-el-filo') {
      return error(422, 'MODELO_INVALIDO', 'No se puede cambiar el identificador del negocio.', [
        {
          ruta: 'negocio.id',
          regla: 'schema',
          mensaje: 'El identificador es la dirección de tu página y no se puede cambiar.',
        },
      ]);
    }
    modelos['barberia-el-filo'] = structuredClone(modelo);
    versionModelo += 1;
    actualizadoEn = new Date().toISOString();
    return { estado: 200, cuerpo: { version: versionModelo } };
  }

  return error(404, 'NO_ENCONTRADO', `El mock no conoce la ruta ${metodo} ${ruta}.`);
}
