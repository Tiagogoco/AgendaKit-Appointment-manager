import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { aPIM, CUALQUIERA_DISPONIBLE } from '../aPIM.js';
import { barberia, consultorio } from './modelos.js';

// 2026-12-01 12:00 en America/Mexico_City (UTC-6).
const MEDIODIA = { ahora: new Date('2026-12-01T18:00:00Z') };

// Props de cada tipo según CONTRATOS.md C3: obligatorias y opcionales.
const PROPS_C3 = {
  Flujo: { requeridas: ['titulo'] },
  Paso: { requeridas: ['titulo', 'completo'] },
  SeleccionUnica: { requeridas: ['campo', 'obligatorio', 'opciones'] },
  SeleccionFecha: { requeridas: ['campo', 'min', 'max', 'diasHabiles'] },
  SeleccionHorario: { requeridas: ['campo', 'origen'] },
  Formulario: { requeridas: [] },
  Campo: { requeridas: ['campo', 'tipoDato', 'obligatorio'], opcionales: ['max'] },
  Resumen: { requeridas: ['items'] },
  Accion: { requeridas: ['accion', 'prioridad'] },
  Mensaje: { requeridas: ['nivel', 'texto'] },
  ListaDatos: { requeridas: ['columnas', 'acciones'] },
  Navegacion: { requeridas: ['items'] },
  Confirmacion: { requeridas: ['texto', 'accionConfirmar', 'accionCancelar'] },
};
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

function recorrer(nodo, visitar) {
  visitar(nodo);
  nodo.hijos.forEach((hijo) => recorrer(hijo, visitar));
}

function buscar(raiz, id) {
  let encontrado = null;
  recorrer(raiz, (n) => {
    if (n.id === id) encontrado = n;
  });
  return encontrado;
}

function claves(objeto) {
  return Object.keys(objeto).sort();
}

function comprobarC3(raiz) {
  const ids = new Set();
  recorrer(raiz, (n) => {
    const donde = `nodo ${n.id ?? '(sin id)'}`;
    assert.deepEqual(claves(n), ['etiqueta', 'hijos', 'id', 'props', 'tipo'], donde);
    assert.ok(PROPS_C3[n.tipo], `${donde}: tipo desconocido ${n.tipo}`);
    assert.equal(typeof n.id, 'string', donde);
    assert.ok(!ids.has(n.id), `${donde}: id repetido`);
    ids.add(n.id);
    assert.equal(typeof n.etiqueta, 'string', donde);
    assert.ok(Array.isArray(n.hijos), donde);

    const { requeridas, opcionales = [] } = PROPS_C3[n.tipo];
    for (const prop of requeridas) assert.ok(prop in n.props, `${donde}: falta props.${prop}`);
    for (const prop of Object.keys(n.props)) {
      assert.ok(
        requeridas.includes(prop) || opcionales.includes(prop),
        `${donde}: props.${prop} no está en C3`
      );
    }

    const p = n.props;
    switch (n.tipo) {
      case 'Paso':
        assert.equal(typeof p.completo, 'boolean', donde);
        break;
      case 'SeleccionUnica':
        assert.equal(typeof p.obligatorio, 'boolean', donde);
        for (const opcion of p.opciones) {
          assert.ok('valor' in opcion && typeof opcion.titulo === 'string', donde);
          for (const clave of Object.keys(opcion)) {
            assert.ok(['valor', 'titulo', 'detalle'].includes(clave), `${donde}: opción.${clave}`);
          }
        }
        break;
      case 'SeleccionFecha':
        assert.match(p.min, FECHA, donde);
        assert.match(p.max, FECHA, donde);
        assert.ok(
          p.diasHabiles.every((d) => DIAS.includes(d)),
          donde
        );
        break;
      case 'SeleccionHorario':
        assert.equal(p.origen, 'api-disponibilidad', donde);
        break;
      case 'Campo':
        assert.ok(['texto', 'telefono', 'email'].includes(p.tipoDato), donde);
        assert.equal(typeof p.obligatorio, 'boolean', donde);
        break;
      case 'Resumen':
        for (const item of p.items) assert.deepEqual(claves(item), ['etiqueta', 'valor'], donde);
        break;
      case 'Accion':
        assert.ok(['primaria', 'secundaria'].includes(p.prioridad), donde);
        break;
      case 'Mensaje':
        assert.ok(['exito', 'error', 'aviso'].includes(p.nivel), donde);
        break;
    }
  });
}

function congelar(objeto) {
  Object.values(objeto).forEach((v) => typeof v === 'object' && v !== null && congelar(v));
  return Object.freeze(objeto);
}

function conReglas(modelo, reglas) {
  return { ...modelo, reglas: { ...modelo.reglas, ...reglas } };
}

describe('aPIM con el modelo de la barbería', () => {
  test('genera el Flujo "Reservar" con los pasos de §5.2 en orden', () => {
    const pim = aPIM(barberia, {}, MEDIODIA);
    assert.equal(pim.tipo, 'Flujo');
    assert.equal(pim.props.titulo, 'Reservar');
    assert.deepEqual(
      pim.hijos.map((n) => n.id),
      [
        'paso-servicio',
        'paso-empleado',
        'paso-horario',
        'paso-datos',
        'paso-confirmar',
        'mensaje-exito',
      ]
    );
    assert.deepEqual(
      pim.hijos.filter((n) => n.tipo === 'Paso').map((n) => n.props.titulo),
      ['Servicio', 'Empleado', 'Horario', 'Tus datos', 'Confirmar']
    );
  });

  test('el paso "Servicio" ofrece los 3 servicios con duración y precio (PV-01)', () => {
    const seleccion = buscar(aPIM(barberia, {}, MEDIODIA), 'seleccion-servicio');
    assert.equal(seleccion.etiqueta, '¿Qué servicio quieres?');
    assert.equal(seleccion.props.obligatorio, true);
    assert.deepEqual(seleccion.props.opciones, [
      { valor: 'corte', titulo: 'Corte clásico', detalle: '30 min · $150' },
      { valor: 'barba', titulo: 'Arreglo de barba', detalle: '15 min · $80' },
      { valor: 'completo', titulo: 'Corte + barba', detalle: '45 min · $210' },
    ]);
  });

  test('con permitirElegirEmpleado: false no hay paso "Empleado" (PV-03)', () => {
    const modelo = conReglas(barberia, { permitirElegirEmpleado: false });
    const pim = aPIM(modelo, { servicioId: 'corte', empleadoId: 'ana' }, MEDIODIA);
    assert.equal(buscar(pim, 'paso-empleado'), null);
    assert.equal(buscar(pim, 'seleccion-empleado'), null);
    recorrer(pim, (n) => assert.notEqual(n.props.titulo, 'Empleado'));
    const resumen = buscar(pim, 'resumen');
    assert.ok(resumen.props.items.every((item) => item.etiqueta !== 'Empleado'));
  });

  test('con servicioId "completo" el paso "Empleado" solo ofrece a Luis (PV-02)', () => {
    const seleccion = buscar(
      aPIM(barberia, { servicioId: 'completo' }, MEDIODIA),
      'seleccion-empleado'
    );
    assert.deepEqual(seleccion.props.opciones, [
      { valor: 'luis', titulo: 'Luis' },
      { valor: null, titulo: CUALQUIERA_DISPONIBLE },
    ]);
  });

  test('con servicioId "corte" ofrece a Luis y a Ana', () => {
    const seleccion = buscar(
      aPIM(barberia, { servicioId: 'corte' }, MEDIODIA),
      'seleccion-empleado'
    );
    assert.deepEqual(
      seleccion.props.opciones.map((o) => o.valor),
      ['luis', 'ana', null]
    );
  });

  test('sin servicio elegido solo ofrece "Cualquiera disponible"', () => {
    const pim = aPIM(barberia, {}, MEDIODIA);
    assert.deepEqual(buscar(pim, 'seleccion-empleado').props.opciones, [
      { valor: null, titulo: CUALQUIERA_DISPONIBLE },
    ]);
    assert.equal(buscar(pim, 'paso-servicio').props.completo, false);
    assert.equal(buscar(pim, 'paso-empleado').props.completo, false);
  });

  test('marca completos los pasos según el contexto', () => {
    const conAna = aPIM(barberia, { servicioId: 'corte', empleadoId: 'ana' }, MEDIODIA);
    assert.equal(buscar(conAna, 'paso-servicio').props.completo, true);
    assert.equal(buscar(conAna, 'paso-empleado').props.completo, true);

    const cualquiera = aPIM(barberia, { servicioId: 'corte', empleadoId: null }, MEDIODIA);
    assert.equal(buscar(cualquiera, 'paso-empleado').props.completo, true);

    // Ana no ofrece "completo": la elección no es válida y se ignora.
    const invalido = aPIM(barberia, { servicioId: 'completo', empleadoId: 'ana' }, MEDIODIA);
    assert.equal(buscar(invalido, 'paso-empleado').props.completo, false);

    const inexistente = aPIM(barberia, { servicioId: 'tinte' }, MEDIODIA);
    assert.equal(buscar(inexistente, 'paso-servicio').props.completo, false);
  });

  test('SeleccionFecha calcula min, max y diasHabiles desde reglas y horario', () => {
    const fecha = buscar(aPIM(barberia, {}, MEDIODIA), 'seleccion-fecha');
    assert.deepEqual(fecha.props, {
      campo: 'fecha',
      min: '2026-12-01',
      max: '2026-12-31',
      diasHabiles: ['mar', 'mie', 'jue', 'vie', 'sab'],
    });
  });

  test('las fechas se calculan en la zona horaria del negocio', () => {
    // 2026-12-02 03:00 UTC sigue siendo 1 de diciembre (21:00) en Ciudad de México.
    const noche = buscar(
      aPIM(barberia, {}, { ahora: new Date('2026-12-02T03:00:00Z') }),
      'seleccion-fecha'
    );
    assert.equal(noche.props.min, '2026-12-01');
    assert.equal(noche.props.max, '2026-12-31');

    // A las 22:30 la anticipación mínima de 2 h ya cae en el día siguiente.
    const tarde = buscar(
      aPIM(barberia, {}, { ahora: new Date('2026-12-02T04:30:00Z') }),
      'seleccion-fecha'
    );
    assert.equal(tarde.props.min, '2026-12-02');
    assert.equal(tarde.props.max, '2026-12-31');
  });

  test('diasHabiles usa el horario propio del empleado elegido (RD-02)', () => {
    const ana = buscar(
      aPIM(barberia, { servicioId: 'corte', empleadoId: 'ana' }, MEDIODIA),
      'seleccion-fecha'
    );
    assert.deepEqual(ana.props.diasHabiles, ['sab']);

    const luis = buscar(
      aPIM(barberia, { servicioId: 'corte', empleadoId: 'luis' }, MEDIODIA),
      'seleccion-fecha'
    );
    assert.deepEqual(luis.props.diasHabiles, ['mar', 'mie', 'jue', 'vie', 'sab']);
  });

  test('el paso "Horario" pide la hora a la API de disponibilidad', () => {
    const horario = buscar(aPIM(barberia, {}, MEDIODIA), 'seleccion-horario');
    assert.deepEqual(horario.props, { campo: 'inicio', origen: 'api-disponibilidad' });
  });

  test('el formulario tiene nombre y teléfono obligatorios y correo opcional', () => {
    const formulario = buscar(aPIM(barberia, {}, MEDIODIA), 'formulario-datos');
    assert.deepEqual(
      formulario.hijos.map((c) => [c.props.campo, c.props.tipoDato, c.props.obligatorio]),
      [
        ['cliente.nombre', 'texto', true],
        ['cliente.telefono', 'telefono', true],
        ['cliente.email', 'email', false],
      ]
    );
  });

  test('el paso "Confirmar" resume las elecciones y tiene la acción primaria', () => {
    const contexto = { servicioId: 'corte', empleadoId: null, fecha: '2026-12-05' };
    const pim = aPIM(barberia, contexto, MEDIODIA);
    assert.deepEqual(buscar(pim, 'resumen').props.items, [
      { etiqueta: 'Servicio', valor: 'Corte clásico' },
      { etiqueta: 'Empleado', valor: CUALQUIERA_DISPONIBLE },
      { etiqueta: 'Fecha', valor: 'sábado 5 de diciembre' },
    ]);
    const accion = buscar(pim, 'accion-confirmar');
    assert.equal(accion.etiqueta, 'Confirmar cita');
    assert.deepEqual(accion.props, { accion: 'confirmar-cita', prioridad: 'primaria' });
  });

  test('todos los nodos cumplen C3 en cada variante', () => {
    const contextos = [
      {},
      { servicioId: 'completo' },
      { servicioId: 'corte', empleadoId: 'ana', fecha: '2026-12-05' },
      { servicioId: 'corte', empleadoId: null },
      {
        servicioId: 'corte',
        empleadoId: 'luis',
        fecha: '2026-12-05',
        inicio: '2026-12-05T10:30:00-06:00',
        cliente: { nombre: 'Mario López', telefono: '2221112233', email: 'mario@correo.mx' },
      },
      { servicioId: 'corte', fecha: '2026-12-05', cliente: { nombre: 'Mario' } },
    ];
    for (const contexto of contextos) {
      comprobarC3(aPIM(barberia, contexto, MEDIODIA));
      comprobarC3(aPIM(conReglas(barberia, { permitirElegirEmpleado: false }), contexto, MEDIODIA));
    }
  });

  test('es pura: no modifica el modelo ni el contexto y repite el resultado', () => {
    const modelo = congelar(structuredClone(barberia));
    const contexto = congelar({ servicioId: 'corte', empleadoId: 'luis' });
    const primero = aPIM(modelo, contexto, MEDIODIA);
    assert.deepEqual(aPIM(modelo, contexto, MEDIODIA), primero);
    assert.deepEqual(modelo, barberia);
  });
});

describe('aPIM con inicio y cliente en el contexto (C3)', () => {
  const base = { servicioId: 'corte', empleadoId: 'luis', fecha: '2026-12-05' };
  const inicio = '2026-12-05T10:30:00-06:00';
  const cliente = { nombre: 'Mario López', telefono: '2221112233', email: 'mario@correo.mx' };

  test('el resumen muestra la hora y los datos capturados', () => {
    const pim = aPIM(barberia, { ...base, inicio, cliente }, MEDIODIA);
    assert.deepEqual(buscar(pim, 'resumen').props.items, [
      { etiqueta: 'Servicio', valor: 'Corte clásico' },
      { etiqueta: 'Empleado', valor: 'Luis' },
      { etiqueta: 'Fecha', valor: 'sábado 5 de diciembre' },
      { etiqueta: 'Hora', valor: '10:30' },
      { etiqueta: 'Nombre', valor: 'Mario López' },
      { etiqueta: 'Teléfono', valor: '2221112233' },
      { etiqueta: 'Correo', valor: 'mario@correo.mx' },
    ]);
  });

  test('sin inicio ni cliente el resumen queda como antes', () => {
    assert.deepEqual(
      buscar(aPIM(barberia, base, MEDIODIA), 'resumen').props.items.map((i) => i.etiqueta),
      ['Servicio', 'Empleado', 'Fecha']
    );
  });

  test('"Horario" queda completo cuando hay un inicio en la fecha elegida', () => {
    assert.equal(buscar(aPIM(barberia, base, MEDIODIA), 'paso-horario').props.completo, false);
    assert.equal(
      buscar(aPIM(barberia, { ...base, inicio }, MEDIODIA), 'paso-horario').props.completo,
      true
    );
  });

  test('un inicio de otro día, o sin servicio, se ignora', () => {
    const otroDia = aPIM(barberia, { ...base, inicio: '2026-12-12T10:30:00-06:00' }, MEDIODIA);
    assert.equal(buscar(otroDia, 'paso-horario').props.completo, false);
    assert.ok(buscar(otroDia, 'resumen').props.items.every((i) => i.etiqueta !== 'Hora'));

    const sinServicio = aPIM(barberia, { fecha: '2026-12-05', inicio }, MEDIODIA);
    assert.equal(buscar(sinServicio, 'paso-horario').props.completo, false);
  });

  test('"Tus datos" queda completo con nombre y teléfono; el correo es opcional', () => {
    const completo = (c) =>
      buscar(aPIM(barberia, { ...base, cliente: c }, MEDIODIA), 'paso-datos').props.completo;
    assert.equal(completo(undefined), false);
    assert.equal(completo({ nombre: 'Mario' }), false);
    assert.equal(completo({ nombre: '   ', telefono: '2221112233' }), false);
    assert.equal(completo({ nombre: 'Mario', telefono: '2221112233' }), true);
  });

  test('un cliente parcial no rompe nada y solo muestra lo capturado', () => {
    const pim = aPIM(barberia, { ...base, cliente: { nombre: ' Mario ', email: '' } }, MEDIODIA);
    const items = buscar(pim, 'resumen').props.items;
    assert.deepEqual(items.at(-1), { etiqueta: 'Nombre', valor: 'Mario' });
    assert.ok(items.every((i) => !['Teléfono', 'Correo'].includes(i.etiqueta)));
  });

  test('"Confirmar" nunca queda completo: registra la cita, no captura un dato', () => {
    const pim = aPIM(barberia, { ...base, inicio, cliente }, MEDIODIA);
    assert.equal(buscar(pim, 'paso-confirmar').props.completo, false);
  });

  test('no modifica el contexto que recibe', () => {
    const contexto = congelar(structuredClone({ ...base, inicio, cliente }));
    assert.doesNotThrow(() => aPIM(barberia, contexto, MEDIODIA));
  });
});

describe('aPIM con el modelo del consultorio', () => {
  test('no tiene paso "Empleado" porque permitirElegirEmpleado es false', () => {
    const pim = aPIM(consultorio, { servicioId: 'limpieza', empleadoId: 'dr-jorge' }, MEDIODIA);
    assert.deepEqual(
      pim.hijos.map((n) => n.id),
      ['paso-servicio', 'paso-horario', 'paso-datos', 'paso-confirmar', 'mensaje-exito']
    );
    assert.deepEqual(buscar(pim, 'resumen').props.items, [
      { etiqueta: 'Servicio', valor: 'Limpieza dental' },
    ]);
  });

  test('ofrece sus servicios con duración y precio, incluido un precio con centavos', () => {
    const seleccion = buscar(aPIM(consultorio, {}, MEDIODIA), 'seleccion-servicio');
    assert.deepEqual(
      seleccion.props.opciones.map((o) => o.detalle),
      ['30 min · $300', '30 min · $450.50', '60 min · $1500']
    );
  });

  test('aplica su anticipación de 24 h, sus 60 días de adelanto y su horario', () => {
    const fecha = buscar(aPIM(consultorio, {}, MEDIODIA), 'seleccion-fecha');
    assert.deepEqual(fecha.props, {
      campo: 'fecha',
      min: '2026-12-02',
      max: '2027-01-30',
      diasHabiles: ['lun', 'mar', 'mie', 'jue', 'vie', 'sab'],
    });
  });

  test('todos los nodos cumplen C3', () => {
    comprobarC3(aPIM(consultorio, {}, MEDIODIA));
    comprobarC3(aPIM(consultorio, { servicioId: 'endodoncia', fecha: '2026-12-07' }, MEDIODIA));
  });

  test('la misma función produce una página distinta para cada negocio (PV-10)', () => {
    assert.notDeepEqual(aPIM(barberia, {}, MEDIODIA), aPIM(consultorio, {}, MEDIODIA));
  });
});
