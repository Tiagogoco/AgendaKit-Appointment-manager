import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ??= 'postgres://localhost:5432/no_se_usa';
process.env.JWT_SECRET ??= 'no-se-usa';
const { crearServicioPanel } = await import('./panelCitas.js');

const modelo = {
  negocio: { zonaHoraria: 'America/Mexico_City' },
  empleados: [{ id: 'luis', nombre: 'Luis' }],
};
const negocioA = { id: 1, modelo };
const negocioB = { id: 2, modelo };

let filas;
let escrituras;

const fila = (id, negocioId, estado, inicio) => ({
  id,
  negocio_id: negocioId,
  estado,
  inicio: new Date(inicio),
  fin: new Date(new Date(inicio).getTime() + 30 * 60000),
  servicio_id: 'corte',
  servicio_nombre: 'Corte clásico',
  empleado_id: 'luis',
  cliente_nombre: 'Cliente',
  cliente_telefono: '2221112233',
  cliente_email: null,
});

function crear({ simularCarrera } = {}) {
  return crearServicioPanel({
    listarCitas: async (negocioId, desde, hasta) =>
      filas
        .filter((f) => f.negocio_id === negocioId && f.inicio >= desde && f.inicio < hasta)
        .sort((a, b) => a.inicio - b.inicio || a.id - b.id),
    buscarCita: async (id, negocioId) =>
      filas.find((f) => f.id === id && f.negocio_id === negocioId) ?? null,
    actualizarEstado: async (id, negocioId, actual, nuevo) => {
      simularCarrera?.(filas);
      const f = filas.find((x) => x.id === id && x.negocio_id === negocioId && x.estado === actual);
      if (!f) return null;
      f.estado = nuevo;
      escrituras += 1;
      return f;
    },
  });
}

beforeEach(() => {
  escrituras = 0;
  filas = [
    fila(1, 1, 'pendiente', '2026-12-01T16:00:00Z'),
    fila(2, 1, 'confirmada', '2026-12-02T16:00:00Z'),
    fila(3, 1, 'cancelada', '2026-12-03T16:00:00Z'),
    fila(4, 1, 'completada', '2026-12-08T05:59:00Z'),
    fila(5, 1, 'pendiente', '2026-12-08T06:00:00Z'),
    fila(6, 2, 'pendiente', '2026-12-02T16:00:00Z'),
  ];
});

const error = (codigo, estado) => (e) => {
  assert.equal(e.name, 'ErrorApi');
  assert.equal(e.codigo, codigo);
  assert.equal(e.estado, estado);
  return true;
};

describe('verCitas', () => {
  test('devuelve las citas del rango, ordenadas, con la forma de C5', async () => {
    const r = await crear().verCitas(negocioA, { desde: '2026-12-01', hasta: '2026-12-07' });
    assert.deepEqual(
      r.citas.map((c) => c.id),
      [1, 2, 3, 4]
    );
    assert.deepEqual(Object.keys(r), ['citas']);
    assert.deepEqual(Object.keys(r.citas[0]), [
      'id',
      'estado',
      'inicio',
      'fin',
      'servicio',
      'empleado',
      'cliente',
    ]);
  });

  test('el rango incluye todo el día "hasta" en la zona del negocio', async () => {
    const r = await crear().verCitas(negocioA, { desde: '2026-12-07', hasta: '2026-12-07' });
    assert.deepEqual(
      r.citas.map((c) => c.id),
      [4]
    );
    const siguiente = await crear().verCitas(negocioA, {
      desde: '2026-12-08',
      hasta: '2026-12-08',
    });
    assert.deepEqual(
      siguiente.citas.map((c) => c.id),
      [5]
    );
  });

  test('incluye citas de todos los estados', async () => {
    const r = await crear().verCitas(negocioA, { desde: '2026-12-01', hasta: '2026-12-07' });
    assert.deepEqual(
      r.citas.map((c) => c.estado),
      ['pendiente', 'confirmada', 'cancelada', 'completada']
    );
  });

  test('un negocio solo ve sus propias citas', async () => {
    const a = await crear().verCitas(negocioA, { desde: '2026-12-01', hasta: '2026-12-31' });
    const b = await crear().verCitas(negocioB, { desde: '2026-12-01', hasta: '2026-12-31' });
    assert.ok(a.citas.every((c) => c.id !== 6));
    assert.deepEqual(
      b.citas.map((c) => c.id),
      [6]
    );
  });

  test('un rango sin citas devuelve una lista vacía', async () => {
    const r = await crear().verCitas(negocioA, { desde: '2027-01-01', hasta: '2027-01-02' });
    assert.deepEqual(r, { citas: [] });
  });

  test('parámetros faltantes, con otro formato, repetidos o invertidos: 422', async () => {
    const malos = [
      {},
      { desde: '2026-12-01' },
      { hasta: '2026-12-07' },
      { desde: '01/12/2026', hasta: '2026-12-07' },
      { desde: '2026-13-01', hasta: '2026-12-07' },
      { desde: ['2026-12-01', '2026-12-02'], hasta: '2026-12-07' },
      { desde: '2026-12-07', hasta: '2026-12-01' },
    ];
    for (const parametros of malos) {
      await assert.rejects(
        crear().verCitas(negocioA, parametros),
        error('PARAMETROS_INVALIDOS', 422)
      );
    }
  });
});

describe('cambiarEstadoDeCita', () => {
  test('pendiente → confirmada devuelve la cita actualizada', async () => {
    const r = await crear().cambiarEstadoDeCita(negocioA, '1', { estado: 'confirmada' });
    assert.equal(r.id, 1);
    assert.equal(r.estado, 'confirmada');
    assert.equal(r.cliente.nombre, 'Cliente');
    assert.equal(filas[0].estado, 'confirmada');
  });

  test('recorre el ciclo completo: confirmar y completar', async () => {
    const s = crear();
    await s.cambiarEstadoDeCita(negocioA, '1', { estado: 'confirmada' });
    const r = await s.cambiarEstadoDeCita(negocioA, '1', { estado: 'completada' });
    assert.equal(r.estado, 'completada');
  });

  test('cancelada → confirmada: 409 TRANSICION_INVALIDA y no se escribe nada', async () => {
    await assert.rejects(
      crear().cambiarEstadoDeCita(negocioA, '3', { estado: 'confirmada' }),
      error('TRANSICION_INVALIDA', 409)
    );
    assert.equal(escrituras, 0);
    assert.equal(filas[2].estado, 'cancelada');
  });

  test('las transiciones no permitidas dan 409, incluida la del mismo estado', async () => {
    const casos = [
      ['1', 'completada'],
      ['1', 'pendiente'],
      ['2', 'pendiente'],
      ['2', 'confirmada'],
      ['4', 'cancelada'],
      ['4', 'confirmada'],
    ];
    for (const [id, estado] of casos) {
      await assert.rejects(
        crear().cambiarEstadoDeCita(negocioA, id, { estado }),
        error('TRANSICION_INVALIDA', 409),
        `${id} → ${estado}`
      );
    }
    assert.equal(escrituras, 0);
  });

  test('cita inexistente: 404 CITA_NO_ENCONTRADA', async () => {
    await assert.rejects(
      crear().cambiarEstadoDeCita(negocioA, '999', { estado: 'confirmada' }),
      error('CITA_NO_ENCONTRADA', 404)
    );
  });

  test('un dueño no puede modificar citas de otro negocio: 404 y no se escribe nada', async () => {
    await assert.rejects(
      crear().cambiarEstadoDeCita(negocioB, '1', { estado: 'confirmada' }),
      error('CITA_NO_ENCONTRADA', 404)
    );
    await assert.rejects(
      crear().cambiarEstadoDeCita(negocioA, '6', { estado: 'confirmada' }),
      error('CITA_NO_ENCONTRADA', 404)
    );
    assert.equal(escrituras, 0);
    assert.equal(filas[0].estado, 'pendiente');
    assert.equal(filas[5].estado, 'pendiente');
  });

  test('ids que no son un entero positivo razonable: 404 sin consultar la base', async () => {
    for (const id of ['abc', '1.5', '-1', '0', '', '99999999999', '1; DROP TABLE citas']) {
      await assert.rejects(
        crear().cambiarEstadoDeCita(negocioA, id, { estado: 'confirmada' }),
        error('CITA_NO_ENCONTRADA', 404),
        id
      );
    }
  });

  test('estado ausente, desconocido o de otro tipo: 422 DATOS_INVALIDOS', async () => {
    for (const cuerpo of [undefined, null, {}, { estado: 'archivada' }, { estado: 3 }, 'texto']) {
      await assert.rejects(crear().cambiarEstadoDeCita(negocioA, '1', cuerpo), (e) => {
        error('DATOS_INVALIDOS', 422)(e);
        assert.equal(e.detalles[0].campo, 'estado');
        return true;
      });
    }
    assert.equal(escrituras, 0);
  });

  test('si la cita cambió mientras tanto, responde 409 con el estado más reciente', async () => {
    const s = crear({
      simularCarrera: (todas) => {
        todas[0].estado = 'cancelada';
      },
    });
    await assert.rejects(s.cambiarEstadoDeCita(negocioA, '1', { estado: 'confirmada' }), (e) => {
      error('TRANSICION_INVALIDA', 409)(e);
      assert.match(e.message, /cancelada/);
      return true;
    });
    assert.equal(filas[0].estado, 'cancelada');
  });
});
