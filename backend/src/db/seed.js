import bcrypt from 'bcrypt';
import { validarModelo } from '@agendakit/modelado/validacion/validarModelo.js';
import barberia from '@agendakit/modelado/ejemplos/barberia.json' with { type: 'json' };
import consultorio from '@agendakit/modelado/ejemplos/consultorio.json' with { type: 'json' };
import { cerrarPool, pool } from './pool.js';
import { construirCitas, plantillasBarberia, plantillasConsultorio } from './citasEjemplo.js';

const PASSWORD_DEMO = 'demo1234';

const negocios = [
  { email: 'dueno@elfilo.mx', modelo: barberia, plantillas: plantillasBarberia },
  { email: 'dueno@consultorio.mx', modelo: consultorio, plantillas: plantillasConsultorio },
];

function comprobarModelos() {
  for (const { modelo } of negocios) {
    const { valido, errores } = validarModelo(modelo);
    if (!valido) {
      const detalle = errores.map((e) => `  [${e.regla}] ${e.ruta}: ${e.mensaje}`).join('\n');
      throw new Error(`El modelo "${modelo.negocio.id}" no es válido:\n${detalle}`);
    }
  }
}

async function cargar() {
  comprobarModelos();
  const hash = await bcrypt.hash(PASSWORD_DEMO, 10);
  const ahora = new Date();
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query('DELETE FROM usuarios WHERE email = ANY($1)', [
      negocios.map((n) => n.email),
    ]);
    for (const { email, modelo, plantillas } of negocios) {
      const usuario = await cliente.query(
        'INSERT INTO usuarios (email, password_hash) VALUES ($1, $2) RETURNING id',
        [email, hash]
      );
      const negocio = await cliente.query(
        'INSERT INTO negocios (usuario_id, slug, modelo) VALUES ($1, $2, $3) RETURNING id',
        [usuario.rows[0].id, modelo.negocio.id, JSON.stringify(modelo)]
      );
      const citas = construirCitas(modelo, plantillas, ahora);
      for (const c of citas) {
        await cliente.query(
          `INSERT INTO citas (negocio_id, servicio_id, servicio_nombre, empleado_id, inicio, fin,
             cliente_nombre, cliente_telefono, cliente_email, estado)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            negocio.rows[0].id,
            c.servicioId,
            c.servicioNombre,
            c.empleadoId,
            c.inicio,
            c.fin,
            c.cliente.nombre,
            c.cliente.telefono,
            c.cliente.email,
            c.estado,
          ]
        );
      }
      console.log(`${modelo.negocio.id}: usuario ${email}, ${citas.length} citas.`);
    }
    await cliente.query('COMMIT');
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}

try {
  await cargar();
  console.log('Seed cargado.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await cerrarPool();
}
