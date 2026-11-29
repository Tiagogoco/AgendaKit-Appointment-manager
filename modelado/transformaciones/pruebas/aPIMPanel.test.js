import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  accionesPermitidas,
  aPIMCitas,
  aPIMConfirmacionCancelar,
  aPIMNavegacion,
} from '../aPIMPanel.js';
import { aPSM } from '../aPSM.js';

describe('PIM del panel', () => {
  const navegacion = aPIMNavegacion({ slug: 'barberia-el-filo', nombre: 'Barbería El Filo' });

  test('la navegación cumple C3 y lleva a citas, editor y la página pública', () => {
    assert.deepEqual(Object.keys(navegacion).sort(), ['etiqueta', 'hijos', 'id', 'props', 'tipo']);
    assert.equal(navegacion.tipo, 'Navegacion');
    assert.deepEqual(
      navegacion.props.items.map((i) => i.ruta),
      ['/panel', '/panel/editor', '/n/barberia-el-filo']
    );
  });

  test('R10: barra lateral en Web, pestañas inferiores en Móvil', () => {
    assert.equal(aPSM(navegacion, 'web').componente, 'BarraLateral');
    assert.equal(aPSM(navegacion, 'movil').componente, 'PestanasInferiores');
    assert.deepEqual(aPSM(navegacion, 'movil').props.items, navegacion.props.items);
  });
});

describe('panel de citas', () => {
  const cita = {
    id: 42,
    cliente: { nombre: 'Mario López' },
    servicio: { nombre: 'Corte clásico' },
  };

  test('solo se ofrecen las transiciones de §8.1', () => {
    assert.deepEqual(accionesPermitidas('pendiente'), ['confirmar', 'cancelar']);
    assert.deepEqual(accionesPermitidas('confirmada'), ['completar', 'cancelar']);
    assert.deepEqual(accionesPermitidas('completada'), []);
    assert.deepEqual(accionesPermitidas('cancelada'), []);
  });

  test('R9: tabla en Web, tarjetas en Móvil', () => {
    const dia = aPIMCitas({ vista: 'dia' });
    assert.equal(aPSM(dia, 'web').componente, 'TablaDatos');
    assert.equal(aPSM(dia, 'movil').componente, 'TarjetasApiladas');
  });

  test('R12: la semana se reemplaza por rejilla en Web y por agenda por día en Móvil', () => {
    const semana = aPIMCitas({ vista: 'semana' });
    assert.equal(semana.props.columnas[0].campo, 'dia');
    assert.equal(aPSM(semana, 'web').componente, 'RejillaSemana');
    assert.equal(aPSM(semana, 'movil').componente, 'AgendaPorDia');
  });

  test('R11: confirmar la cancelación es modal en Web y hoja completa en Móvil', () => {
    const confirmacion = aPIMConfirmacionCancelar(cita);
    assert.deepEqual(Object.keys(confirmacion.props).sort(), [
      'accionCancelar',
      'accionConfirmar',
      'texto',
    ]);
    assert.match(confirmacion.props.texto, /Mario López/);
    assert.equal(aPSM(confirmacion, 'web').componente, 'Modal');
    assert.equal(aPSM(confirmacion, 'movil').componente, 'HojaPantallaCompleta');
  });

  test('los nodos de ListaDatos cumplen C3', () => {
    const lista = aPIMCitas({ vista: 'dia' });
    assert.deepEqual(Object.keys(lista.props).sort(), ['acciones', 'columnas']);
    assert.ok(lista.props.columnas.every((c) => c.campo && c.etiqueta));
  });
});
