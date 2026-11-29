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

function slugDe(ruta) {
  return ruta.match(/^\/n\/([^/?]+)/)?.[1];
}

export function responderMock(ruta, opciones = {}) {
  const metodo = (opciones.method ?? 'GET').toUpperCase();
  const [camino, consulta] = ruta.split('?');
  const parametros = new URLSearchParams(consulta ?? '');

  if (metodo === 'GET' && camino === '/salud') {
    return { estado: 200, cuerpo: { ok: true } };
  }

  if (metodo === 'POST' && camino === '/auth/login') {
    return {
      estado: 200,
      cuerpo: {
        token: 'token-de-prueba',
        negocio: { slug: 'barberia-el-filo', nombre: 'Barbería El Filo' },
      },
    };
  }

  if (metodo === 'GET' && /^\/n\/[^/]+\/modelo$/.test(camino)) {
    const modelo = modelos[slugDe(camino)];
    if (!modelo) {
      return error(404, 'NEGOCIO_NO_ENCONTRADO', 'No existe un negocio con esa dirección.');
    }
    return { estado: 200, cuerpo: modelo };
  }

  if (metodo === 'GET' && /^\/n\/[^/]+\/disponibilidad$/.test(camino)) {
    const fecha = parametros.get('fecha');
    const servicio = parametros.get('servicio');
    if (!fecha || !servicio) {
      return error(422, 'PARAMETROS_INVALIDOS', 'Faltan los parámetros servicio y fecha.');
    }
    return {
      estado: 200,
      cuerpo: {
        fecha,
        servicio,
        horarios: [
          { inicio: `${fecha}T10:00:00-06:00`, empleados: ['luis', 'ana'] },
          { inicio: `${fecha}T10:15:00-06:00`, empleados: ['luis'] },
        ],
      },
    };
  }

  if (metodo === 'POST' && /^\/n\/[^/]+\/citas$/.test(camino)) {
    const cuerpo = opciones.body ? JSON.parse(opciones.body) : {};
    return {
      estado: 201,
      cuerpo: {
        id: 42,
        estado: 'pendiente',
        inicio: cuerpo.inicio ?? '2026-12-05T10:00:00-06:00',
        fin: '2026-12-05T10:30:00-06:00',
        servicio: { id: 'corte', nombre: 'Corte clásico' },
        empleado: { id: 'luis', nombre: 'Luis' },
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
