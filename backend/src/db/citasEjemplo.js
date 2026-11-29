const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

export const plantillasBarberia = [
  {
    dia: 'mar',
    hora: '10:00',
    servicioId: 'corte',
    empleadoId: 'luis',
    cliente: { nombre: 'Mario López', telefono: '2221112233', email: null },
    estado: 'confirmada',
  },
  {
    dia: 'mar',
    hora: '11:00',
    servicioId: 'completo',
    empleadoId: 'luis',
    cliente: { nombre: 'Jorge Ramírez', telefono: '2222223344', email: 'jorge@example.com' },
    estado: 'pendiente',
  },
  {
    dia: 'mie',
    hora: '17:30',
    servicioId: 'barba',
    empleadoId: 'luis',
    cliente: { nombre: 'Carlos Pérez', telefono: '2223334455', email: null },
    estado: 'cancelada',
  },
  {
    dia: 'vie',
    hora: '18:15',
    servicioId: 'corte',
    empleadoId: 'luis',
    cliente: { nombre: 'Diego Hernández', telefono: '2224445566', email: null },
    estado: 'pendiente',
  },
  {
    dia: 'sab',
    hora: '10:30',
    servicioId: 'corte',
    empleadoId: 'ana',
    cliente: { nombre: 'Sofía Morales', telefono: '2225556677', email: 'sofia@example.com' },
    estado: 'confirmada',
  },
];

export const plantillasConsultorio = [
  {
    dia: 'lun',
    hora: '09:00',
    servicioId: 'consulta',
    empleadoId: 'dra-ramirez',
    cliente: { nombre: 'Laura Mendoza', telefono: '2226667788', email: null },
    estado: 'confirmada',
  },
  {
    dia: 'mar',
    hora: '10:00',
    servicioId: 'limpieza',
    empleadoId: 'dra-ramirez',
    cliente: { nombre: 'Pablo Ruiz', telefono: '2227778899', email: 'pablo@example.com' },
    estado: 'pendiente',
  },
  {
    dia: 'mie',
    hora: '11:00',
    servicioId: 'consulta',
    empleadoId: 'dr-torres',
    cliente: { nombre: 'Elena Castro', telefono: '2228889900', email: null },
    estado: 'confirmada',
  },
  {
    dia: 'jue',
    hora: '16:00',
    servicioId: 'blanqueamiento',
    empleadoId: 'dra-ramirez',
    cliente: { nombre: 'Andrés Vega', telefono: '2229990011', email: null },
    estado: 'pendiente',
  },
  {
    dia: 'sab',
    hora: '09:30',
    servicioId: 'limpieza',
    empleadoId: 'dra-ramirez',
    cliente: { nombre: 'Marta Solís', telefono: '2220001122', email: null },
    estado: 'cancelada',
  },
];

function fechaLocal(instante, zona) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(instante);
}

function desfaseDe(zona, instante) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zona,
    timeZoneName: 'longOffset',
  }).formatToParts(instante);
  const texto = partes.find((p) => p.type === 'timeZoneName').value;
  return texto === 'GMT' ? '+00:00' : texto.replace('GMT', '');
}

export function lunesDeLaSemana(ahora, zona) {
  const [anio, mes, dia] = fechaLocal(ahora, zona).split('-').map(Number);
  const hoy = new Date(Date.UTC(anio, mes - 1, dia));
  const diaSemana = (hoy.getUTCDay() + 6) % 7;
  hoy.setUTCDate(hoy.getUTCDate() - diaSemana);
  return hoy;
}

export function construirCitas(modelo, plantillas, ahora = new Date()) {
  const zona = modelo.negocio.zonaHoraria;
  const lunes = lunesDeLaSemana(ahora, zona);
  return plantillas.map((p) => {
    const servicio = modelo.servicios.find((s) => s.id === p.servicioId);
    const dia = new Date(lunes);
    dia.setUTCDate(dia.getUTCDate() + DIAS.indexOf(p.dia));
    const fecha = dia.toISOString().slice(0, 10);
    const referencia = new Date(`${fecha}T12:00:00Z`);
    const inicio = new Date(`${fecha}T${p.hora}:00${desfaseDe(zona, referencia)}`);
    const fin = new Date(inicio.getTime() + servicio.duracionMin * 60000);
    let estado = p.estado;
    if (estado !== 'cancelada' && fin < ahora) estado = 'completada';
    return {
      servicioId: servicio.id,
      servicioNombre: servicio.nombre,
      empleadoId: p.empleadoId,
      inicio,
      fin,
      cliente: p.cliente,
      estado,
    };
  });
}
