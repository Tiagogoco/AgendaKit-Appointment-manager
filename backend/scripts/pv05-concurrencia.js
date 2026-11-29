const base = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 3001}/api`;
const slug = process.argv[2] ?? 'barberia-el-filo';

async function pedir(ruta, opciones) {
  const respuesta = await fetch(`${base}${ruta}`, opciones);
  return { estado: respuesta.status, cuerpo: await respuesta.json() };
}

function fechaDentroDe(dias, zona) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(Date.now() + dias * 86400000);
}

async function buscarHorario(modelo, { minEmpleados, excluir }) {
  const zona = modelo.negocio.zonaHoraria;
  for (let dias = 3; dias <= modelo.reglas.diasMaxAdelanto; dias += 1) {
    const fecha = fechaDentroDe(dias, zona);
    for (const servicio of modelo.servicios) {
      const ruta = `/n/${slug}/disponibilidad?servicio=${servicio.id}&fecha=${fecha}`;
      const { estado, cuerpo } = await pedir(ruta);
      if (estado !== 200) continue;
      const horario = cuerpo.horarios.find(
        (h) => h.empleados.length >= minEmpleados && h.inicio !== excluir
      );
      if (horario) return { servicio, horario };
    }
  }
  throw new Error('No se encontró ningún horario libre para la prueba.');
}

function cuerpoCita(servicioId, empleadoId, inicio, n) {
  return {
    servicioId,
    empleadoId,
    inicio,
    cliente: { nombre: `Prueba PV-05 ${n}`, telefono: '2220000000', email: null },
  };
}

function lanzarAlMismoTiempo(cantidad, hacerCuerpo) {
  return Promise.all(
    Array.from({ length: cantidad }, (_, i) =>
      pedir(`/n/${slug}/citas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hacerCuerpo(i + 1)),
      })
    )
  );
}

const resumen = (resultados) =>
  resultados.map((r) => `${r.estado}${r.cuerpo.error ? ' ' + r.cuerpo.error.codigo : ''}`);

const fallos = [];
function comprobar(descripcion, cumple, detalle) {
  console.log(`${cumple ? '✔' : '✖'} ${descripcion}${cumple ? '' : ` → ${detalle}`}`);
  if (!cumple) fallos.push(descripcion);
}

const { estado, cuerpo: modelo } = await pedir(`/n/${slug}/modelo`);
if (estado !== 200) {
  console.error(`No se pudo leer el modelo de "${slug}" en ${base} (HTTP ${estado}).`);
  process.exit(2);
}

const mismoEmpleado = await buscarHorario(modelo, { minEmpleados: 1 });
const empleadoFijo = mismoEmpleado.horario.empleados[0];
console.log(
  `\nCaso 1 (PV-05): 2 POST simultáneos, mismo horario ${mismoEmpleado.horario.inicio} con ${empleadoFijo}`
);
const dos = await lanzarAlMismoTiempo(2, (n) =>
  cuerpoCita(mismoEmpleado.servicio.id, empleadoFijo, mismoEmpleado.horario.inicio, n)
);
const estados = dos.map((r) => r.estado).sort();
comprobar('un 201 y un 409', estados.join() === '201,409', resumen(dos).join(' | '));
comprobar(
  'el 409 es HORARIO_OCUPADO',
  dos.some((r) => r.estado === 409 && r.cuerpo.error.codigo === 'HORARIO_OCUPADO'),
  resumen(dos).join(' | ')
);

const otro = await buscarHorario(modelo, {
  minEmpleados: 1,
  excluir: mismoEmpleado.horario.inicio,
});
const empleadoEstres = otro.horario.empleados[0];
const PETICIONES = 6;
console.log(
  `\nCaso 1b: ${PETICIONES} POST simultáneos, mismo horario ${otro.horario.inicio} con ${empleadoEstres}`
);
const muchas = await lanzarAlMismoTiempo(PETICIONES, (n) =>
  cuerpoCita(otro.servicio.id, empleadoEstres, otro.horario.inicio, n)
);
comprobar(
  `1 cita creada y ${PETICIONES - 1} rechazadas`,
  muchas.filter((r) => r.estado === 201).length === 1 &&
    muchas.filter((r) => r.estado === 409).length === PETICIONES - 1,
  resumen(muchas).join(' | ')
);

let variosEmpleados = null;
try {
  variosEmpleados = await buscarHorario(modelo, { minEmpleados: 2 });
} catch {
  console.log('\nCaso 2 omitido: ningún horario libre tiene dos empleados disponibles.');
}
if (variosEmpleados) {
  const { servicio, horario } = variosEmpleados;
  const disponibles = horario.empleados.length;
  console.log(
    `\nCaso 2: ${disponibles + 1} POST simultáneos con "cualquiera disponible" en ${horario.inicio} (${disponibles} empleados libres)`
  );
  const varios = await lanzarAlMismoTiempo(disponibles + 1, (n) =>
    cuerpoCita(servicio.id, null, horario.inicio, n)
  );
  const creadas = varios.filter((r) => r.estado === 201);
  const rechazadas = varios.filter((r) => r.estado === 409);
  comprobar(
    `${disponibles} citas creadas y 1 rechazada`,
    creadas.length === disponibles && rechazadas.length === 1,
    resumen(varios).join(' | ')
  );
  comprobar(
    'cada cita creada quedó con un empleado distinto',
    new Set(creadas.map((r) => r.cuerpo.empleado.id)).size === creadas.length,
    creadas.map((r) => r.cuerpo.empleado.id).join(', ')
  );
}

console.log(
  fallos.length === 0 ? '\nPV-05 correcto.' : `\n${fallos.length} comprobaciones fallaron.`
);
process.exit(fallos.length === 0 ? 0 : 1);
