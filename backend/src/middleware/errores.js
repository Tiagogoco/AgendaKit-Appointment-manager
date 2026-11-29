export class ErrorApi extends Error {
  constructor(estado, codigo, mensaje, detalles = null) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

export function noEncontrado(req, res) {
  res.status(404).json({
    error: {
      codigo: 'NO_ENCONTRADO',
      mensaje: `La ruta ${req.method} ${req.originalUrl} no existe.`,
      detalles: null,
    },
  });
}

export function manejadorDeErrores(error, req, res, _next) {
  if (error instanceof ErrorApi) {
    res.status(error.estado).json({
      error: {
        codigo: error.codigo,
        mensaje: error.message,
        detalles: error.detalles ?? null,
      },
    });
    return;
  }

  if (error.type === 'entity.parse.failed') {
    res.status(422).json({
      error: {
        codigo: 'DATOS_INVALIDOS',
        mensaje: 'El cuerpo de la petición no es un JSON válido. Revisa que esté bien escrito.',
        detalles: null,
      },
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    error: {
      codigo: 'ERROR_INTERNO',
      mensaje: 'Ocurrió un error inesperado. Intenta de nuevo.',
      detalles: null,
    },
  });
}
