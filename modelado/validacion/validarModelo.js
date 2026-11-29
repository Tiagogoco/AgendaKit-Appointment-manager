import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../metamodelo/agendakit-1.0.schema.json' with { type: 'json' };
import { restricciones } from './restricciones.js';

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validarEsquema = ajv.compile(esquema);

const TIPOS = {
  string: 'un texto',
  integer: 'un número entero',
  number: 'un número',
  boolean: 'verdadero o falso',
  array: 'una lista',
  object: 'un objeto',
};

const PATRONES = {
  [esquema.$defs.Slug.pattern]:
    'debe tener entre 3 y 60 caracteres, solo minúsculas sin acentos, números y guiones (por ejemplo "corte-clasico")',
  [esquema.$defs.Negocio.properties.telefono.pattern]:
    'debe tener exactamente 10 dígitos, sin espacios ni guiones',
  [esquema.$defs.Presentacion.properties.colorPrimario.pattern]:
    'debe ser un color hexadecimal de 6 dígitos, como "#1F2937"',
  [esquema.$defs.Hora.pattern]: 'debe tener formato HH:MM de 24 horas, como "09:30"',
};

function aRuta(instancePath) {
  return instancePath
    .split('/')
    .slice(1)
    .map((parte) => parte.replace(/~1/g, '/').replace(/~0/g, '~'))
    .reduce(
      (ruta, parte) =>
        /^\d+$/.test(parte) ? `${ruta}[${parte}]` : ruta ? `${ruta}.${parte}` : parte,
      ''
    );
}

function valorEn(modelo, ruta) {
  const partes = ruta.match(/[^.[\]]+/g) ?? [];
  return partes.reduce((actual, parte) => actual?.[parte], modelo);
}

function etiqueta(modelo, ruta) {
  const m = ruta.match(/^(servicios|empleados)\[(\d+)\]/);
  const nombre = m ? valorEn(modelo, `${m[1]}[${m[2]}].nombre`) : undefined;
  return typeof nombre === 'string' && nombre ? ` (de "${nombre}")` : '';
}

function unirRuta(base, campo) {
  return base ? `${base}.${campo}` : campo;
}

function traducir(err, modelo) {
  const base = aRuta(err.instancePath);
  const { keyword, params } = err;
  let ruta = base || '(modelo)';
  let mensaje;
  switch (keyword) {
    case 'required': {
      ruta = unirRuta(base, params.missingProperty);
      const extra =
        params.missingProperty === 'horario' && /^empleados\[\d+\]$/.test(base)
          ? ' Si el empleado usa el horario general, escribe una lista vacía: "horario": [].'
          : '';
      mensaje = `Falta el campo "${ruta}"${etiqueta(modelo, ruta)}. Agrégalo al modelo.${extra}`;
      break;
    }
    case 'additionalProperties':
      ruta = unirRuta(base, params.additionalProperty);
      mensaje = `El campo "${ruta}" no existe en el metamodelo. Quítalo o revisa que esté bien escrito.`;
      break;
    case 'type':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} debe ser ${TIPOS[params.type] ?? params.type}.`;
      break;
    case 'enum':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} debe ser uno de estos valores: ${params.allowedValues.join(', ')}.`;
      break;
    case 'const':
      mensaje = `"${ruta}" debe ser exactamente ${JSON.stringify(params.allowedValue)}.`;
      break;
    case 'pattern':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} ${PATRONES[params.pattern] ?? `no cumple el formato ${params.pattern}`}.`;
      break;
    case 'minItems':
      mensaje = `La lista "${ruta}"${etiqueta(modelo, ruta)} debe tener al menos ${params.limit} elemento${params.limit === 1 ? '' : 's'}. Agrega uno.`;
      break;
    case 'minLength':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} no puede estar vacío.`;
      break;
    case 'maxLength':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} puede tener como máximo ${params.limit} caracteres. Acórtalo.`;
      break;
    case 'minimum':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} debe ser ${params.limit} o más.`;
      break;
    case 'maximum':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} debe ser ${params.limit} o menos.`;
      break;
    case 'exclusiveMinimum':
      mensaje = `"${ruta}"${etiqueta(modelo, ruta)} debe ser mayor que ${params.limit}.`;
      break;
    default:
      mensaje = `"${ruta}" no es válido: ${err.message}. Revisa el valor.`;
  }
  return { ruta, regla: 'schema', mensaje };
}

export function validarModelo(modelo) {
  if (modelo === null || typeof modelo !== 'object' || Array.isArray(modelo)) {
    return {
      valido: false,
      errores: [
        {
          ruta: '(modelo)',
          regla: 'schema',
          mensaje: 'El modelo debe ser un objeto JSON con los campos del metamodelo agendakit/1.0.',
        },
      ],
    };
  }
  if (!validarEsquema(modelo)) {
    return {
      valido: false,
      errores: validarEsquema.errors.map((err) => traducir(err, modelo)),
    };
  }
  const errores = restricciones.flatMap((restriccion) => restriccion(modelo));
  return { valido: errores.length === 0, errores };
}
