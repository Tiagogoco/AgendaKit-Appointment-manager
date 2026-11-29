const NOMBRE_DIA = {
  lun: 'lunes',
  mar: 'martes',
  mie: 'miércoles',
  jue: 'jueves',
  vie: 'viernes',
  sab: 'sábado',
  dom: 'domingo',
};

const error = (ruta, regla, mensaje) => ({ ruta, regla, mensaje });

const textoBloque = (b) => `${NOMBRE_DIA[b.dia] ?? b.dia} de ${b.inicio} a ${b.fin}`;

function duplicados(items, campo, rutaLista, regla, etiqueta) {
  const vistos = new Map();
  const errores = [];
  items.forEach((item, i) => {
    const id = item[campo];
    if (vistos.has(id)) {
      errores.push(
        error(
          `${rutaLista}[${i}].${campo}`,
          regla,
          `El id "${id}" está repetido en ${etiqueta} (posiciones ${vistos.get(id) + 1} y ${i + 1}). Cambia uno de los dos para que cada id sea único.`
        )
      );
    } else {
      vistos.set(id, i);
    }
  });
  return errores;
}

function bloquesDelModelo(modelo) {
  const bloques = modelo.horario.map((bloque, i) => ({
    bloque,
    ruta: `horario[${i}]`,
    dueno: 'el horario general del negocio',
  }));
  modelo.empleados.forEach((emp, e) => {
    emp.horario.forEach((bloque, i) => {
      bloques.push({
        bloque,
        ruta: `empleados[${e}].horario[${i}]`,
        dueno: `el horario de "${emp.nombre}"`,
      });
    });
  });
  return bloques;
}

export function duracionValida(modelo) {
  const errores = [];
  modelo.servicios.forEach((s, i) => {
    if (!(s.duracionMin > 0 && s.duracionMin % 15 === 0)) {
      errores.push(
        error(
          `servicios[${i}].duracionMin`,
          'duracionValida',
          `La duración de "${s.nombre}" debe ser múltiplo de 15 minutos (por ejemplo 15, 30 o 45).`
        )
      );
    }
  });
  return errores;
}

export function precioNoNegativo(modelo) {
  const errores = [];
  modelo.servicios.forEach((s, i) => {
    if (!(s.precio >= 0)) {
      errores.push(
        error(
          `servicios[${i}].precio`,
          'precioNoNegativo',
          `El precio de "${s.nombre}" no puede ser negativo. Usa 0 si el servicio es gratuito.`
        )
      );
    }
  });
  return errores;
}

export function rangoValido(modelo) {
  const errores = [];
  for (const { bloque, ruta, dueno } of bloquesDelModelo(modelo)) {
    if (!(bloque.inicio < bloque.fin)) {
      errores.push(
        error(
          `${ruta}.fin`,
          'rangoValido',
          `En ${dueno}, el bloque del ${textoBloque(bloque)} termina antes de empezar. La hora de fin debe ser posterior a la de inicio.`
        )
      );
    }
  }
  return errores;
}

export function idsServicioUnicos(modelo) {
  return duplicados(modelo.servicios, 'id', 'servicios', 'idsServicioUnicos', 'los servicios');
}

export function idsEmpleadoUnicos(modelo) {
  return duplicados(modelo.empleados, 'id', 'empleados', 'idsEmpleadoUnicos', 'los empleados');
}

export function servicioConEmpleado(modelo) {
  const errores = [];
  modelo.servicios.forEach((s, i) => {
    if (!modelo.empleados.some((e) => e.servicios.includes(s.id))) {
      errores.push(
        error(
          `servicios[${i}].id`,
          'servicioConEmpleado',
          `Ningún empleado ofrece el servicio "${s.nombre}". Agrega "${s.id}" a la lista de servicios de algún empleado o elimina el servicio.`
        )
      );
    }
  });
  return errores;
}

export function serviciosExisten(modelo) {
  const ids = new Set(modelo.servicios.map((s) => s.id));
  const errores = [];
  modelo.empleados.forEach((emp, e) => {
    emp.servicios.forEach((id, i) => {
      if (!ids.has(id)) {
        errores.push(
          error(
            `empleados[${e}].servicios[${i}]`,
            'serviciosExisten',
            `El empleado "${emp.nombre}" ofrece el servicio "${id}", pero ese servicio no existe. Créalo o quítalo de la lista de ${emp.nombre}.`
          )
        );
      }
    });
  });
  return errores;
}

export function horarioDentroDelGeneral(modelo) {
  const errores = [];
  modelo.empleados.forEach((emp, e) => {
    emp.horario.forEach((b, i) => {
      const delDia = modelo.horario.filter((g) => g.dia === b.dia);
      const cabe = delDia.some((g) => g.inicio <= b.inicio && b.fin <= g.fin);
      if (cabe) return;
      const dia = NOMBRE_DIA[b.dia] ?? b.dia;
      const detalle =
        delDia.length === 0
          ? `el negocio no abre el ${dia}`
          : `el negocio atiende el ${dia} ${delDia.map((g) => `de ${g.inicio} a ${g.fin}`).join(' y ')}`;
      errores.push(
        error(
          `empleados[${e}].horario[${i}]`,
          'horarioDentroDelGeneral',
          `El horario de "${emp.nombre}" el ${dia} (de ${b.inicio} a ${b.fin}) queda fuera del horario general: ${detalle}. Ajusta el horario de ${emp.nombre} o amplía el horario general.`
        )
      );
    });
  });
  return errores;
}

export function intervaloValido(modelo) {
  const { intervaloMin } = modelo.reglas;
  if ([15, 30, 60].includes(intervaloMin)) return [];
  return [
    error(
      'reglas.intervaloMin',
      'intervaloValido',
      `El intervalo entre horarios debe ser de 15, 30 o 60 minutos; recibimos ${intervaloMin}. Elige uno de esos valores.`
    ),
  ];
}

export function adelantoValido(modelo) {
  const { diasMaxAdelanto } = modelo.reglas;
  if (diasMaxAdelanto >= 1 && diasMaxAdelanto <= 90) return [];
  return [
    error(
      'reglas.diasMaxAdelanto',
      'adelantoValido',
      `Los días máximos de adelanto deben estar entre 1 y 90; recibimos ${diasMaxAdelanto}. Escribe un número dentro de ese rango.`
    ),
  ];
}

export const restricciones = [
  duracionValida,
  precioNoNegativo,
  rangoValido,
  idsServicioUnicos,
  idsEmpleadoUnicos,
  servicioConEmpleado,
  serviciosExisten,
  horarioDentroDelGeneral,
  intervaloValido,
  adelantoValido,
];
