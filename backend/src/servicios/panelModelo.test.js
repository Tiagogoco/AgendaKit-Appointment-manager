import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validarModelo } from '@agendakit/modelado/validacion/validarModelo.js';
import barberia from '@agendakit/modelado/ejemplos/barberia.json' with { type: 'json' };

process.env.DATABASE_URL ??= 'postgres://localhost:5432/no_se_usa';
process.env.JWT_SECRET ??= 'no-se-usa';
const { crearServicioModelo } = await import('./panelModelo.js');

let guardados;
let versionEnBase;

function crear() {
  return crearServicioModelo({
    validar: validarModelo,
    guardar: async (negocioId, modelo, versionEsperada) => {
      guardados.push({ negocioId, modelo, versionEsperada });
      if (versionEsperada !== versionEnBase) return null;
      versionEnBase += 1;
      return { version: versionEnBase };
    },
  });
}

const negocio = () => ({
  id: 10,
  slug: 'barberia-el-filo',
  version: 3,
  modelo: structuredClone(barberia),
  actualizado_en: new Date('2026-12-01T16:00:00Z'),
});

const modeloEditado = (cambio) => {
  const m = structuredClone(barberia);
  cambio?.(m);
  return m;
};

const rechazo = (codigo, estado) => (e) => {
  assert.equal(e.name, 'ErrorApi');
  assert.equal(e.codigo, codigo);
  assert.equal(e.estado, estado);
  return true;
};

beforeEach(() => {
  guardados = [];
  versionEnBase = 3;
});

describe('verModelo', () => {
  test('devuelve { modelo, version, actualizadoEn } con la fecha en la zona del negocio', () => {
    const r = crear().verModelo(negocio());
    assert.deepEqual(Object.keys(r), ['modelo', 'version', 'actualizadoEn']);
    assert.deepEqual(r.modelo, barberia);
    assert.equal(r.version, 3);
    assert.equal(r.actualizadoEn, '2026-12-01T10:00:00-06:00');
  });
});

describe('publicarModelo: modelo válido', () => {
  test('guarda con la versión esperada y devuelve la versión nueva', async () => {
    const nuevo = modeloEditado((m) => {
      m.reglas.permitirElegirEmpleado = false;
      m.presentacion.colorPrimario = '#0F766E';
    });
    const r = await crear().publicarModelo(negocio(), { modelo: nuevo, version: 3 });
    assert.deepEqual(r, { version: 4 });
    assert.equal(guardados.length, 1);
    assert.equal(guardados[0].negocioId, 10);
    assert.equal(guardados[0].versionEsperada, 3);
    assert.deepEqual(guardados[0].modelo, nuevo);
  });

  test('publicar sin cambios también es válido y sube la versión', async () => {
    const r = await crear().publicarModelo(negocio(), { modelo: barberia, version: 3 });
    assert.deepEqual(r, { version: 4 });
  });
});

describe('publicarModelo: modelo inválido (422 MODELO_INVALIDO)', () => {
  test('una restricción semántica: duracionMin 20 reporta duracionValida con su ruta (PV-07)', async () => {
    const malo = modeloEditado((m) => {
      m.servicios[0].duracionMin = 20;
    });
    await assert.rejects(crear().publicarModelo(negocio(), { modelo: malo, version: 3 }), (e) => {
      rechazo('MODELO_INVALIDO', 422)(e);
      assert.deepEqual(e.detalles, [
        {
          ruta: 'servicios[0].duracionMin',
          regla: 'duracionValida',
          mensaje:
            'La duración de "Corte clásico" debe ser múltiplo de 15 minutos (por ejemplo 15, 30 o 45).',
        },
      ]);
      return true;
    });
    assert.equal(guardados.length, 0);
  });

  test('un error de esquema reporta regla "schema"', async () => {
    const malo = modeloEditado((m) => {
      m.negocio.tipo = 'pizzeria';
    });
    await assert.rejects(crear().publicarModelo(negocio(), { modelo: malo, version: 3 }), (e) => {
      rechazo('MODELO_INVALIDO', 422)(e);
      assert.equal(e.detalles[0].regla, 'schema');
      assert.equal(e.detalles[0].ruta, 'negocio.tipo');
      return true;
    });
    assert.equal(guardados.length, 0);
  });

  test('sin modelo o con un modelo que no es objeto', async () => {
    for (const modelo of [undefined, null, 'texto', 42, []]) {
      await assert.rejects(
        crear().publicarModelo(negocio(), { modelo, version: 3 }),
        rechazo('MODELO_INVALIDO', 422)
      );
    }
    assert.equal(guardados.length, 0);
  });

  test('un modelo inválido con una versión vieja da 422, no 409 (no se pierden las ediciones)', async () => {
    const malo = modeloEditado((m) => {
      m.servicios[0].duracionMin = 20;
    });
    await assert.rejects(
      crear().publicarModelo(negocio(), { modelo: malo, version: 1 }),
      rechazo('MODELO_INVALIDO', 422)
    );
    assert.equal(guardados.length, 0);
  });
});

describe('publicarModelo: el id del negocio no cambia', () => {
  test('cambiar negocio.id da 422 MODELO_INVALIDO con la regla idInmutable y no guarda', async () => {
    const cambiado = modeloEditado((m) => {
      m.negocio.id = 'otra-barberia';
    });
    await assert.rejects(
      crear().publicarModelo(negocio(), { modelo: cambiado, version: 3 }),
      (e) => {
        rechazo('MODELO_INVALIDO', 422)(e);
        assert.equal(e.detalles.length, 1);
        assert.equal(e.detalles[0].ruta, 'negocio.id');
        assert.equal(e.detalles[0].regla, 'idInmutable');
        assert.match(e.detalles[0].mensaje, /"barberia-el-filo".*"otra-barberia"/);
        return true;
      }
    );
    assert.equal(guardados.length, 0);
  });

  test('un cambio de mayúsculas también cuenta como cambio', async () => {
    const cambiado = modeloEditado((m) => {
      m.negocio.id = 'Barberia-El-Filo';
    });
    await assert.rejects(
      crear().publicarModelo(negocio(), { modelo: cambiado, version: 3 }),
      (e) => e.codigo === 'MODELO_INVALIDO'
    );
  });

  test('el cambio de id se reporta junto con los demás errores', async () => {
    const malo = modeloEditado((m) => {
      m.negocio.id = 'otra-barberia';
      m.servicios[0].duracionMin = 20;
    });
    await assert.rejects(crear().publicarModelo(negocio(), { modelo: malo, version: 3 }), (e) => {
      assert.deepEqual(e.detalles.map((d) => d.regla).sort(), ['duracionValida', 'idInmutable']);
      return true;
    });
  });

  test('el cambio de id se detecta aunque el modelo tenga errores de esquema', async () => {
    const malo = modeloEditado((m) => {
      m.negocio.id = 'otra-barberia';
      m.negocio.tipo = 'pizzeria';
    });
    await assert.rejects(crear().publicarModelo(negocio(), { modelo: malo, version: 3 }), (e) => {
      assert.ok(e.detalles.some((d) => d.regla === 'idInmutable'));
      assert.ok(e.detalles.some((d) => d.regla === 'schema'));
      return true;
    });
  });
});

describe('publicarModelo: versión (bloqueo optimista)', () => {
  test('una versión vieja da 409 VERSION_DESACTUALIZADA', async () => {
    await assert.rejects(
      crear().publicarModelo(negocio(), { modelo: barberia, version: 2 }),
      rechazo('VERSION_DESACTUALIZADA', 409)
    );
    assert.equal(versionEnBase, 3);
  });

  test('una versión adelantada tampoco coincide', async () => {
    await assert.rejects(
      crear().publicarModelo(negocio(), { modelo: barberia, version: 4 }),
      rechazo('VERSION_DESACTUALIZADA', 409)
    );
  });

  test('dos publicaciones con la misma versión: la segunda recibe 409', async () => {
    const s = crear();
    assert.deepEqual(await s.publicarModelo(negocio(), { modelo: barberia, version: 3 }), {
      version: 4,
    });
    await assert.rejects(
      s.publicarModelo(negocio(), { modelo: barberia, version: 3 }),
      rechazo('VERSION_DESACTUALIZADA', 409)
    );
    assert.deepEqual(await s.publicarModelo(negocio(), { modelo: barberia, version: 4 }), {
      version: 5,
    });
  });

  test('versión ausente, no entera o menor que 1: 422 DATOS_INVALIDOS', async () => {
    for (const version of [undefined, null, '3', 3.5, 0, -1, NaN]) {
      await assert.rejects(
        crear().publicarModelo(negocio(), { modelo: barberia, version }),
        (e) => {
          rechazo('DATOS_INVALIDOS', 422)(e);
          assert.equal(e.detalles[0].campo, 'version');
          return true;
        }
      );
    }
    for (const cuerpo of [undefined, null, 'texto']) {
      await assert.rejects(
        crear().publicarModelo(negocio(), cuerpo),
        rechazo('DATOS_INVALIDOS', 422)
      );
    }
    assert.equal(guardados.length, 0);
  });
});
