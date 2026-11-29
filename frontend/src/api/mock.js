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

const modelos = { 'barberia-el-filo': modeloBarberia };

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
    return { estado: 200, cuerpo: modelo };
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
    return {
      estado: 201,
      cuerpo: {
        id: ++ultimoId,
        estado: 'pendiente',
        inicio: cita.inicio,
        fin: sumarMinutos(cita.inicio, servicio.duracionMin),
        servicio: { id: servicio.id, nombre: servicio.nombre },
        empleado: { id: empleado.id, nombre: empleado.nombre },
      },
    };
  }

  if (metodo === 'GET' && camino === '/panel/citas') {
    return {
      estado: 200,
      cuerpo: {
        citas: [
          {
            id: 42,
            estado: 'pendiente',
            inicio: '2026-12-05T10:00:00-06:00',
            fin: '2026-12-05T10:30:00-06:00',
            servicio: { id: 'corte', nombre: 'Corte clásico' },
            empleado: { id: 'luis', nombre: 'Luis' },
            cliente: { nombre: 'Mario López', telefono: '2221112233', email: null },
          },
        ],
      },
    };
  }

  if (metodo === 'GET' && camino === '/panel/modelo') {
    return {
      estado: 200,
      cuerpo: { modelo: modeloBarberia, version: 1, actualizadoEn: '2026-11-28T12:00:00-06:00' },
    };
  }

  if (metodo === 'PUT' && camino === '/panel/modelo') {
    return { estado: 200, cuerpo: { version: 2 } };
  }

  return error(404, 'NO_ENCONTRADO', `El mock no conoce la ruta ${metodo} ${ruta}.`);
}
