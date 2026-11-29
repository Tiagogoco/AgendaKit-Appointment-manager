import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { aPIMNavegacion } from '../aPIMPanel.js';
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
