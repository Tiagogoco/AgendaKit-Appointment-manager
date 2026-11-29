// Sintaxis concreta en formularios (PROYECTO.md §4.3): misma sintaxis abstracta que el JSON.
import { conElemento, conValor, idDeRuta, sinElemento } from './rutas.js';

const DIAS = [
  ['lun', 'Lunes'],
  ['mar', 'Martes'],
  ['mie', 'Miércoles'],
  ['jue', 'Jueves'],
  ['vie', 'Viernes'],
  ['sab', 'Sábado'],
  ['dom', 'Domingo'],
];
const TIPOS = [
  ['barberia', 'Barbería'],
  ['consultorio', 'Consultorio'],
  ['estetica', 'Estética'],
  ['estudio', 'Estudio'],
  ['otro', 'Otro'],
];

function rutaDe(partes) {
  return partes.reduce(
    (ruta, parte) =>
      typeof parte === 'number' ? `${ruta}[${parte}]` : ruta ? `${ruta}.${parte}` : parte,
    ''
  );
}

// Un control del formulario, conectado a una ruta del modelo y a sus errores de C2.
function Control({
  partes,
  etiqueta,
  modelo,
  cambiar,
  errores,
  tipo = 'text',
  opciones,
  ayuda,
  idPropio,
  sinError = false,
  ...resto
}) {
  const ruta = rutaDe(partes);
  const id = idPropio ?? idDeRuta(ruta);
  const valor = partes.reduce((o, p) => o?.[p], modelo);
  // Si dos controles editan la misma ruta (selector y código del color), el error se muestra en uno.
  const mensajes = sinError ? [] : (errores[ruta] ?? []);
  const idAyuda = `${id}-ayuda`;
  const describe = [ayuda ? idAyuda : null, mensajes.length ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');

  const alCambiar = (evento) => {
    const crudo = tipo === 'checkbox' ? evento.target.checked : evento.target.value;
    const final = tipo === 'number' ? (crudo === '' ? '' : Number(crudo)) : crudo;
    cambiar(conValor(modelo, partes, final));
  };

  const comunes = {
    id,
    'aria-invalid': mensajes.length ? true : undefined,
    'aria-describedby': describe || undefined,
    onChange: alCambiar,
    ...resto,
  };

  let entrada;
  if (opciones) {
    entrada = (
      <select {...comunes} value={valor ?? ''}>
        {opciones.map(([v, texto]) => (
          <option key={v} value={v}>
            {texto}
          </option>
        ))}
      </select>
    );
  } else if (tipo === 'checkbox') {
    entrada = <input {...comunes} type="checkbox" checked={Boolean(valor)} />;
  } else if (tipo === 'textarea') {
    entrada = <textarea {...comunes} value={valor ?? ''} rows={3} />;
  } else {
    entrada = <input {...comunes} type={tipo} value={valor ?? ''} />;
  }

  return (
    <div className={`campo ${tipo === 'checkbox' ? 'campo-casilla' : ''}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {entrada}
      {ayuda ? (
        <p id={idAyuda} className="campo-ayuda">
          {ayuda}
        </p>
      ) : null}
      {mensajes.length ? (
        <p id={`${id}-error`} className="campo-error">
          {mensajes.join(' ')}
        </p>
      ) : null}
    </div>
  );
}

function BotonQuitar({ etiqueta, alQuitar }) {
  return (
    <button
      type="button"
      className="boton boton-secundario boton-quitar"
      onClick={alQuitar}
      aria-label={etiqueta}
    >
      Quitar
    </button>
  );
}

function Bloques({ partes, modelo, cambiar, errores, titulo }) {
  const bloques = partes.reduce((o, p) => o?.[p], modelo) ?? [];
  const p = { modelo, cambiar, errores };
  return (
    <fieldset className="grupo">
      <legend>{titulo}</legend>
      {bloques.length === 0 ? (
        <p className="campo-ayuda">Sin bloques: hereda el horario general.</p>
      ) : null}
      {bloques.map((_, i) => (
        <div key={i} className="fila-bloque">
          <Control {...p} partes={[...partes, i, 'dia']} etiqueta="Día" opciones={DIAS} />
          <Control
            {...p}
            partes={[...partes, i, 'inicio']}
            etiqueta="Abre"
            tipo="time"
            step={900}
          />
          <Control {...p} partes={[...partes, i, 'fin']} etiqueta="Cierra" tipo="time" step={900} />
          <BotonQuitar
            etiqueta={`Quitar bloque ${i + 1}`}
            alQuitar={() => cambiar(sinElemento(modelo, partes, i))}
          />
        </div>
      ))}
      <button
        type="button"
        className="boton boton-secundario"
        onClick={() =>
          cambiar(conElemento(modelo, partes, { dia: 'lun', inicio: '09:00', fin: '18:00' }))
        }
      >
        Agregar bloque
      </button>
    </fieldset>
  );
}

export function SeccionNegocio(p) {
  return (
    <div className="seccion-editor">
      <Control {...p} partes={['negocio', 'nombre']} etiqueta="Nombre del negocio" maxLength={80} />
      <Control {...p} partes={['negocio', 'tipo']} etiqueta="Tipo" opciones={TIPOS} />
      <Control
        {...p}
        partes={['negocio', 'telefono']}
        etiqueta="Teléfono"
        tipo="tel"
        inputMode="numeric"
        ayuda="10 dígitos, sin espacios."
      />
      <Control
        {...p}
        partes={['negocio', 'id']}
        etiqueta="Dirección de tu página"
        readOnly
        ayuda="Es la dirección /n/… de tu página; no se puede cambiar."
      />
    </div>
  );
}

export function SeccionServicios(p) {
  const { modelo, cambiar } = p;
  return (
    <div className="seccion-editor">
      {modelo.servicios.map((servicio, i) => (
        <fieldset key={i} className="grupo">
          <legend>{servicio.nombre || `Servicio ${i + 1}`}</legend>
          <div className="fila-dos">
            <Control {...p} partes={['servicios', i, 'nombre']} etiqueta="Nombre" />
            <Control
              {...p}
              partes={['servicios', i, 'id']}
              etiqueta="Identificador"
              ayuda="Minúsculas y guiones."
            />
            <Control
              {...p}
              partes={['servicios', i, 'duracionMin']}
              etiqueta="Duración (min)"
              tipo="number"
              min={15}
              step={15}
            />
            <Control
              {...p}
              partes={['servicios', i, 'precio']}
              etiqueta="Precio ($)"
              tipo="number"
              min={0}
              step="any"
            />
          </div>
          <BotonQuitar
            etiqueta={`Quitar ${servicio.nombre || `servicio ${i + 1}`}`}
            alQuitar={() => cambiar(sinElemento(modelo, ['servicios'], i))}
          />
        </fieldset>
      ))}
      <button
        type="button"
        className="boton boton-secundario"
        onClick={() =>
          cambiar(
            conElemento(modelo, ['servicios'], {
              id: `servicio-${modelo.servicios.length + 1}`,
              nombre: 'Nuevo servicio',
              duracionMin: 30,
              precio: 0,
            })
          )
        }
      >
        Agregar servicio
      </button>
    </div>
  );
}

export function SeccionEmpleados(p) {
  const { modelo, cambiar } = p;
  return (
    <div className="seccion-editor">
      {modelo.empleados.map((empleado, i) => (
        <fieldset key={i} className="grupo">
          <legend>{empleado.nombre || `Empleado ${i + 1}`}</legend>
          <div className="fila-dos">
            <Control {...p} partes={['empleados', i, 'nombre']} etiqueta="Nombre" />
            <Control {...p} partes={['empleados', i, 'id']} etiqueta="Identificador" />
          </div>
          <fieldset
            className="grupo-casillas"
            aria-describedby={`${idDeRuta(`empleados[${i}].servicios`)}-error`}
          >
            <legend>Servicios que ofrece</legend>
            {modelo.servicios.map((servicio) => {
              const marcado = empleado.servicios.includes(servicio.id);
              const id = `ed-empleado-${i}-ofrece-${servicio.id}`;
              return (
                <div key={servicio.id} className="campo-casilla">
                  <input
                    id={id}
                    type="checkbox"
                    checked={marcado}
                    onChange={() =>
                      cambiar(
                        conValor(
                          modelo,
                          ['empleados', i, 'servicios'],
                          marcado
                            ? empleado.servicios.filter((s) => s !== servicio.id)
                            : [...empleado.servicios, servicio.id]
                        )
                      )
                    }
                  />
                  <label htmlFor={id}>{servicio.nombre}</label>
                </div>
              );
            })}
            {(p.errores[`empleados[${i}].servicios`] ?? []).length ? (
              <p id={`${idDeRuta(`empleados[${i}].servicios`)}-error`} className="campo-error">
                {p.errores[`empleados[${i}].servicios`].join(' ')}
              </p>
            ) : null}
          </fieldset>
          <Bloques {...p} partes={['empleados', i, 'horario']} titulo="Horario propio" />
          <BotonQuitar
            etiqueta={`Quitar a ${empleado.nombre || `empleado ${i + 1}`}`}
            alQuitar={() => cambiar(sinElemento(modelo, ['empleados'], i))}
          />
        </fieldset>
      ))}
      <button
        type="button"
        className="boton boton-secundario"
        onClick={() =>
          cambiar(
            conElemento(modelo, ['empleados'], {
              id: `empleado-${modelo.empleados.length + 1}`,
              nombre: 'Nuevo empleado',
              servicios: modelo.servicios[0] ? [modelo.servicios[0].id] : [],
              horario: [],
            })
          )
        }
      >
        Agregar empleado
      </button>
    </div>
  );
}

export function SeccionHorario(p) {
  return (
    <div className="seccion-editor">
      <Bloques {...p} partes={['horario']} titulo="Horario general" />
    </div>
  );
}

export function SeccionReglas(p) {
  return (
    <div className="seccion-editor">
      <Control
        {...p}
        partes={['reglas', 'permitirElegirEmpleado']}
        etiqueta="El cliente puede elegir quién lo atiende"
        tipo="checkbox"
      />
      <Control
        {...p}
        partes={['reglas', 'intervaloMin']}
        etiqueta="Ofrecer un horario cada"
        opciones={[
          [15, '15 minutos'],
          [30, '30 minutos'],
          [60, '60 minutos'],
        ]}
        onChange={(e) =>
          p.cambiar(conValor(p.modelo, ['reglas', 'intervaloMin'], Number(e.target.value)))
        }
      />
      <Control
        {...p}
        partes={['reglas', 'anticipacionMinHoras']}
        etiqueta="Anticipación mínima (horas)"
        tipo="number"
        min={0}
        max={72}
      />
      <Control
        {...p}
        partes={['reglas', 'diasMaxAdelanto']}
        etiqueta="Días máximos de adelanto"
        tipo="number"
        min={1}
        max={90}
      />
    </div>
  );
}

export function SeccionPresentacion(p) {
  return (
    <div className="seccion-editor">
      <div className="fila-color">
        <Control
          {...p}
          partes={['presentacion', 'colorPrimario']}
          etiqueta="Color principal"
          tipo="color"
          sinError
        />
        <Control
          {...p}
          partes={['presentacion', 'colorPrimario']}
          etiqueta="Código del color"
          idPropio="ed-presentacion-colorPrimario-texto"
          ayuda="Formato #RRGGBB."
        />
      </div>
      <Control
        {...p}
        partes={['presentacion', 'mensajeBienvenida']}
        etiqueta="Mensaje de bienvenida"
        tipo="textarea"
        maxLength={140}
        ayuda="Opcional, hasta 140 caracteres."
      />
    </div>
  );
}
