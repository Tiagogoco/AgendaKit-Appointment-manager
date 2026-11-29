import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { aPIM } from '../aPIM.js';
import { aPSM } from '../aPSM.js';
import { barberia, consultorio } from './modelos.js';

const MEDIODIA = { ahora: new Date('2026-12-01T18:00:00Z') };
const CONTEXTO = { servicioId: 'corte', empleadoId: 'ana', fecha: '2026-12-05' };

function recorrer(nodo, visitar) {
  visitar(nodo);
  nodo.hijos.forEach((hijo) => recorrer(hijo, visitar));
}

function lista(nodo) {
  const nodos = [];
  recorrer(nodo, (n) => nodos.push(n));
  return nodos;
}

function buscar(raiz, id) {
  return lista(raiz).find((n) => n.id === id) ?? null;
}

describe('aPSM web', () => {
  const pim = aPIM(barberia, CONTEXTO, MEDIODIA);
  const psm = aPSM(pim, 'web');

  test('aplica R1–R8 de PROYECTO.md §6.1', () => {
    const esperado = {
      'flujo-reservar': 'StepperHorizontal', // R1
      'seleccion-servicio': 'RejillaTarjetas', // R2
      'seleccion-fecha': 'CalendarioMensual', // R3
      'seleccion-horario': 'RejillaChips', // R4
      'formulario-datos': 'FormularioColumnas', // R5
      'campo-nombre': 'Campo', // R6 (se conserva)
      resumen: 'PanelResumenLateral', // R7
      'accion-confirmar': 'BotonFinalPaso', // R8
    };
    for (const [id, componente] of Object.entries(esperado)) {
      assert.equal(buscar(psm, id).componente, componente, id);
    }
    assert.equal(buscar(psm, 'seleccion-servicio').props.columnas, 3);
    assert.equal(buscar(psm, 'formulario-datos').props.columnas, 2);
  });

  test('conserva Paso y convierte Mensaje en Aviso', () => {
    assert.equal(buscar(psm, 'paso-servicio').componente, 'Paso');
    assert.equal(buscar(psm, 'mensaje-exito').componente, 'Aviso');
  });

  test('los nodos cumplen C4 y llevan la etiqueta y las props del PIM', () => {
    const pimPorId = Object.fromEntries(lista(pim).map((n) => [n.id, n]));
    recorrer(psm, (n) => {
      assert.deepEqual(Object.keys(n).sort(), ['componente', 'hijos', 'id', 'props']);
      assert.equal(typeof n.componente, 'string');
      const origen = pimPorId[n.id];
      assert.ok(origen, `el nodo ${n.id} viene del PIM`);
      assert.equal(n.props.etiqueta, origen.etiqueta);
      for (const [clave, valor] of Object.entries(origen.props)) {
        assert.deepEqual(n.props[clave], valor, `${n.id}.props.${clave}`);
      }
    });
  });

  test('preserva la estructura: los mismos nodos en el mismo orden (§6.2)', () => {
    assert.deepEqual(
      lista(psm).map((n) => n.id),
      lista(pim).map((n) => n.id)
    );
  });

  test('una acción secundaria no es el botón al final del paso', () => {
    const accion = {
      tipo: 'Accion',
      id: 'accion-volver',
      etiqueta: 'Volver',
      props: { accion: 'volver', prioridad: 'secundaria' },
      hijos: [],
    };
    assert.equal(aPSM(accion, 'web').componente, 'BotonSecundario');
  });

  test('un tipo PIM sin regla lanza "Sin regla web para <tipo>"', () => {
    const lista = {
      tipo: 'ListaDatos',
      id: 'lista-citas',
      etiqueta: 'Citas',
      props: { columnas: [], acciones: [] },
      hijos: [],
    };
    assert.throws(() => aPSM(lista, 'web'), { message: 'Sin regla web para ListaDatos' });

    const anidado = { ...pim, hijos: [...pim.hijos, lista] };
    assert.throws(() => aPSM(anidado, 'web'), { message: 'Sin regla web para ListaDatos' });
  });

  test('una plataforma desconocida lanza un error', () => {
    assert.throws(() => aPSM(pim, 'reloj'), { message: 'Plataforma desconocida: reloj' });
  });

  test('es pura: no modifica el PIM', () => {
    const copia = structuredClone(pim);
    aPSM(pim, 'web');
    assert.deepEqual(pim, copia);
  });

  test('transforma también el PIM del consultorio, sin paso "Empleado"', () => {
    const psmConsultorio = aPSM(aPIM(consultorio, {}, MEDIODIA), 'web');
    assert.equal(psmConsultorio.componente, 'StepperHorizontal');
    assert.equal(buscar(psmConsultorio, 'paso-empleado'), null);
  });
});

describe('aPSM movil', () => {
  const pim = aPIM(barberia, CONTEXTO, MEDIODIA);
  const psm = aPSM(pim, 'movil');

  test('aplica R1–R8 de PROYECTO.md §6.1', () => {
    const esperado = {
      'flujo-reservar': 'FlujoPorPantallas', // R1
      'seleccion-servicio': 'ListaVertical', // R2
      'seleccion-fecha': 'TiraDias', // R3
      'seleccion-horario': 'ChipsDosColumnas', // R4
      'formulario-datos': 'FormularioColumnas', // R5
      'campo-telefono': 'Campo', // R6 (se conserva)
      resumen: 'HojaResumen', // R7
      'accion-confirmar': 'BotonFijoInferior', // R8
    };
    for (const [id, componente] of Object.entries(esperado)) {
      assert.equal(buscar(psm, id).componente, componente, id);
    }
    assert.equal(buscar(psm, 'formulario-datos').props.columnas, 1);
    assert.equal(buscar(psm, 'seleccion-horario').props.columnas, 2);
    assert.equal(buscar(psm, 'seleccion-horario').props.areaTactilMin, 44);
  });

  test('un tipo PIM sin regla lanza "Sin regla movil para <tipo>"', () => {
    const navegacion = {
      tipo: 'Navegacion',
      id: 'navegacion-panel',
      etiqueta: 'Panel',
      props: { items: [] },
      hijos: [],
    };
    assert.throws(() => aPSM(navegacion, 'movil'), { message: 'Sin regla movil para Navegacion' });
  });

  test('Web y Móvil preservan estructura, campos y acciones (§6.2)', () => {
    const web = aPSM(pim, 'web');
    const resumen = (raiz) =>
      lista(raiz).map((n) => [n.id, n.props.campo, n.props.obligatorio, n.props.accion]);
    assert.deepEqual(resumen(psm), resumen(web));
    for (const id of ['flujo-reservar', 'seleccion-servicio', 'seleccion-fecha', 'resumen']) {
      assert.notEqual(buscar(psm, id).componente, buscar(web, id).componente, id);
    }
  });
});
