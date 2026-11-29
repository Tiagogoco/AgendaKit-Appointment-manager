import { DateTime } from 'luxon';
import { validarModelo } from '@agendakit/modelado/validacion/validarModelo.js';
import { ErrorApi } from '../middleware/errores.js';
import { guardarModelo } from '../modelos/negocios.js';

function errorDeId(slug, recibido) {
  return {
    ruta: 'negocio.id',
    regla: 'idInmutable',
    mensaje: `El id del negocio ("${slug}") forma parte de la dirección pública y no se puede cambiar; recibimos "${recibido}". Vuelve a escribir "${slug}".`,
  };
}

export function crearServicioModelo({ guardar, validar }) {
  function verModelo(negocio) {
    const zona = negocio.modelo.negocio.zonaHoraria;
    return {
      modelo: negocio.modelo,
      version: negocio.version,
      actualizadoEn: DateTime.fromJSDate(negocio.actualizado_en, { zone: zona }).toISO({
        suppressMilliseconds: true,
      }),
    };
  }

  async function publicarModelo(negocio, cuerpo) {
    const datos = cuerpo !== null && typeof cuerpo === 'object' ? cuerpo : {};
    const { modelo, version } = datos;
    if (!Number.isInteger(version) || version < 1) {
      throw new ErrorApi(
        422,
        'DATOS_INVALIDOS',
        'Envía la versión del modelo que estás editando (un número entero desde 1).',
        [{ campo: 'version', mensaje: 'Debe ser un número entero desde 1.' }]
      );
    }

    const { errores } = validar(modelo);
    const idRecibido = modelo?.negocio?.id;
    if (typeof idRecibido === 'string' && idRecibido !== negocio.slug) {
      errores.push(errorDeId(negocio.slug, idRecibido));
    }
    if (errores.length > 0) {
      throw new ErrorApi(
        422,
        'MODELO_INVALIDO',
        'El modelo tiene errores. Corrígelos y vuelve a publicar.',
        errores
      );
    }

    const guardado = await guardar(negocio.id, modelo, version);
    if (!guardado) {
      throw new ErrorApi(
        409,
        'VERSION_DESACTUALIZADA',
        'Alguien publicó cambios antes que tú y tu versión ya no es la más reciente. Recarga el modelo para ver los cambios.'
      );
    }
    return { version: guardado.version };
  }

  return { verModelo, publicarModelo };
}

export const panelModelo = crearServicioModelo({ guardar: guardarModelo, validar: validarModelo });
