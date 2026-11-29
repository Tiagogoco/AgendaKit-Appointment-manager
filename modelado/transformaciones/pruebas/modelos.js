// Modelos de prueba para las transformaciones.
// Cuando A-05 publique modelado/ejemplos/*.json, estas pruebas deben importarlos de ahí.

// Copia literal del ejemplo de PROYECTO.md §4.3.
export const barberia = {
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

// Modelo propio, construido según la descripción de A-05 (consultorio dental con
// permitirElegirEmpleado: false, servicios de 30 y 60 min e intervaloMin: 30).
// Revisado a mano contra C1 y las restricciones OCL de PROYECTO.md §4.2; todavía no
// existe validarModelo (A-04) para comprobarlo automáticamente.
export const consultorio = {
  metamodelo: 'agendakit/1.0',
  negocio: {
    id: 'consultorio-sonrisa',
    nombre: 'Consultorio Dental Sonrisa',
    tipo: 'consultorio',
    zonaHoraria: 'America/Mexico_City',
    telefono: '2229876543',
  },
  horario: [
    { dia: 'lun', inicio: '09:00', fin: '17:00' },
    { dia: 'mar', inicio: '09:00', fin: '17:00' },
    { dia: 'mie', inicio: '09:00', fin: '17:00' },
    { dia: 'jue', inicio: '09:00', fin: '17:00' },
    { dia: 'vie', inicio: '09:00', fin: '17:00' },
    { dia: 'sab', inicio: '09:00', fin: '13:00' },
  ],
  servicios: [
    { id: 'revision', nombre: 'Revisión general', duracionMin: 30, precio: 300 },
    { id: 'limpieza', nombre: 'Limpieza dental', duracionMin: 30, precio: 450.5 },
    { id: 'endodoncia', nombre: 'Endodoncia', duracionMin: 60, precio: 1500 },
  ],
  empleados: [
    {
      id: 'dra-marta',
      nombre: 'Dra. Marta',
      servicios: ['revision', 'limpieza', 'endodoncia'],
      horario: [],
    },
    {
      id: 'dr-jorge',
      nombre: 'Dr. Jorge',
      servicios: ['revision', 'limpieza'],
      horario: [
        { dia: 'lun', inicio: '09:00', fin: '13:00' },
        { dia: 'mie', inicio: '09:00', fin: '13:00' },
      ],
    },
  ],
  reglas: {
    anticipacionMinHoras: 24,
    diasMaxAdelanto: 60,
    intervaloMin: 30,
    permitirElegirEmpleado: false,
  },
  presentacion: {
    colorPrimario: '#0E7490',
    mensajeBienvenida: 'Agenda tu consulta dental sin llamar.',
  },
};
