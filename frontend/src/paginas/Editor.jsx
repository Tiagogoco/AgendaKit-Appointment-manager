import { useCallback, useEffect, useMemo, useState } from 'react';
import { validarModelo } from '@agendakit/modelado/validacion/validarModelo.js';
import { obtenerModeloPanel, publicarModelo } from '../api/cliente.js';
import {
  SeccionEmpleados,
  SeccionHorario,
  SeccionNegocio,
  SeccionPresentacion,
  SeccionReglas,
  SeccionServicios,
} from '../editor/Formularios.jsx';
import { erroresPorRuta, idDeRuta, seccionDeRuta } from '../editor/rutas.js';
import { VistaPreviaDoble } from '../editor/VistaPrevia.jsx';
import '../editor/editor.css';
import { AvisoGeneral } from '../render/comun/AvisoGeneral.jsx';

const SECCIONES = [
  ['negocio', 'Negocio', SeccionNegocio],
  ['servicios', 'Servicios', SeccionServicios],
  ['empleados', 'Empleados', SeccionEmpleados],
  ['horario', 'Horario', SeccionHorario],
  ['reglas', 'Reglas', SeccionReglas],
  ['presentacion', 'Presentación', SeccionPresentacion],
  ['json', 'JSON', null],
];

// Estados de PROYECTO.md §8.3, con el texto que ve el dueño.
const TEXTO_ESTADO = {
  valido: 'Modelo válido · sin publicar',
  invalido: 'Hay errores: corrígelos para publicar',
  publicado: 'Publicado',
  publicando: 'Publicando…',
};

// B-10: editor del modelo con validación en cada cambio y vista previa Web y Móvil lado a lado.
export function Editor() {
  const [modelo, setModelo] = useState(null);
  const [version, setVersion] = useState(null);
  const [ultimoValido, setUltimoValido] = useState(null);
  const [seccion, setSeccion] = useState('negocio');
  const [textoJson, setTextoJson] = useState('');
  const [errorJson, setErrorJson] = useState(null);
  const [estado, setEstado] = useState('publicado');
  const [aviso, setAviso] = useState(null);
  const [erroresServidor, setErroresServidor] = useState([]);
  const [errorCarga, setErrorCarga] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const respuesta = await obtenerModeloPanel();
      setModelo(respuesta.modelo);
      setUltimoValido(respuesta.modelo);
      setVersion(respuesta.version);
      setTextoJson(JSON.stringify(respuesta.modelo, null, 2));
      setEstado('publicado');
      setErroresServidor([]);
      setErrorJson(null);
      setAviso(null);
    } catch (fallo) {
      setErrorCarga(fallo.mensaje);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Validar en cada cambio (§8.3: Editando → Validando → Válido | Inválido).
  const validacion = useMemo(() => (modelo ? validarModelo(modelo) : null), [modelo]);
  const errores = validacion?.errores ?? [];
  const todosLosErrores = errores.length ? errores : erroresServidor;
  const porRuta = useMemo(() => erroresPorRuta(todosLosErrores), [todosLosErrores]);

  const cambiar = useCallback((nuevo) => {
    setModelo(nuevo);
    setTextoJson(JSON.stringify(nuevo, null, 2));
    setErrorJson(null);
    setErroresServidor([]);
    setAviso(null);
    const resultado = validarModelo(nuevo);
    if (resultado.valido) setUltimoValido(nuevo);
    setEstado(resultado.valido ? 'valido' : 'invalido');
  }, []);

  function cambiarJson(texto) {
    setTextoJson(texto);
    try {
      const nuevo = JSON.parse(texto);
      setErrorJson(null);
      setModelo(nuevo);
      setErroresServidor([]);
      setAviso(null);
      const resultado = validarModelo(nuevo);
      if (resultado.valido) setUltimoValido(nuevo);
      setEstado(resultado.valido ? 'valido' : 'invalido');
    } catch (fallo) {
      setErrorJson(`El texto no es JSON válido: ${fallo.message}`);
      setEstado('invalido');
    }
  }

  // Un error lleva al campo correspondiente: abre su pestaña y le pone el foco.
  function irAError(ruta) {
    const destino = seccionDeRuta(ruta);
    setSeccion(destino);
    requestAnimationFrame(() => {
      const control = document.getElementById(destino === 'json' ? 'ed-json' : idDeRuta(ruta));
      control?.focus();
      control?.scrollIntoView({ block: 'center' });
    });
  }

  async function publicar() {
    setEstado('publicando');
    setAviso(null);
    try {
      const respuesta = await publicarModelo(modelo, version);
      setVersion(respuesta.version);
      setEstado('publicado');
      setAviso({
        nivel: 'exito',
        texto: `Publicado: tu página ya muestra la versión ${respuesta.version}.`,
      });
    } catch (fallo) {
      setEstado('invalido');
      if (fallo.codigo === 'MODELO_INVALIDO' && Array.isArray(fallo.detalles)) {
        setErroresServidor(fallo.detalles);
        setAviso({ nivel: 'error', texto: fallo.mensaje });
      } else if (fallo.codigo === 'VERSION_DESACTUALIZADA') {
        setAviso({ nivel: 'error', texto: fallo.mensaje, recargar: true });
      } else {
        setAviso({ nivel: 'error', texto: fallo.mensaje });
        setEstado(validacion?.valido ? 'valido' : 'invalido');
      }
    }
  }

  if (errorCarga) return <AvisoGeneral aviso={{ nivel: 'error', texto: errorCarga }} />;
  if (!modelo) return <p role="status">Cargando el modelo…</p>;

  const hayErrores = Boolean(errorJson) || todosLosErrores.length > 0;
  const puedePublicar = !hayErrores && estado === 'valido';
  const Seccion = SECCIONES.find(([clave]) => clave === seccion)[2];
  const props = { modelo, cambiar, errores: porRuta };

  return (
    <section className="editor" aria-labelledby="editor-titulo">
      <div className="editor-barra">
        <div>
          <h1 id="editor-titulo">Editor del modelo</h1>
          <p
            className={`editor-estado editor-estado-${hayErrores ? 'invalido' : estado}`}
            role="status"
          >
            <span aria-hidden="true">{hayErrores ? '!' : estado === 'publicado' ? '✓' : '●'}</span>{' '}
            {hayErrores ? TEXTO_ESTADO.invalido : TEXTO_ESTADO[estado]}
            {version ? ` · versión ${version}` : ''}
          </p>
        </div>
        <button
          type="button"
          className="boton boton-primario"
          disabled={!puedePublicar}
          onClick={publicar}
        >
          {estado === 'publicando' ? 'Publicando…' : 'Publicar'}
        </button>
      </div>

      {aviso ? (
        <div className="editor-aviso">
          <AvisoGeneral aviso={aviso} />
          {aviso.recargar ? (
            <button type="button" className="boton boton-secundario" onClick={cargar}>
              Recargar la última versión
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="editor-zonas">
        <div className="editor-edicion">
          <div className="pestanas" role="tablist" aria-label="Partes del modelo">
            {SECCIONES.map(([clave, texto]) => {
              const conError =
                todosLosErrores.some((e) => seccionDeRuta(e.ruta) === clave) ||
                (clave === 'json' && errorJson);
              return (
                <button
                  key={clave}
                  type="button"
                  role="tab"
                  id={`pestana-${clave}`}
                  aria-selected={seccion === clave}
                  aria-controls="editor-panel"
                  onClick={() => setSeccion(clave)}
                >
                  {texto}
                  {conError ? <span className="pestana-error"> (con errores)</span> : null}
                </button>
              );
            })}
          </div>

          <div id="editor-panel" role="tabpanel" aria-labelledby={`pestana-${seccion}`}>
            {Seccion ? (
              <Seccion {...props} />
            ) : (
              <div className="campo">
                <label htmlFor="ed-json">
                  Modelo en JSON (la misma información que los formularios)
                </label>
                <textarea
                  id="ed-json"
                  className="editor-json"
                  spellCheck={false}
                  value={textoJson}
                  onChange={(e) => cambiarJson(e.target.value)}
                  aria-invalid={errorJson ? true : undefined}
                  aria-describedby={errorJson ? 'ed-json-error' : undefined}
                />
                {errorJson ? (
                  <p id="ed-json-error" className="campo-error">
                    {errorJson}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {todosLosErrores.length ? (
            <section className="lista-errores" aria-labelledby="errores-titulo">
              <h2 id="errores-titulo">
                {todosLosErrores.length === 1 ? '1 error' : `${todosLosErrores.length} errores`}
              </h2>
              <ul>
                {todosLosErrores.map((error, i) => (
                  <li key={`${error.ruta}-${i}`}>
                    <button
                      type="button"
                      className="enlace-error"
                      onClick={() => irAError(error.ruta)}
                    >
                      <code>{error.ruta}</code> · <span className="regla">{error.regla}</span>
                    </button>
                    <p>{error.mensaje}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <VistaPreviaDoble modelo={ultimoValido} desactualizada={hayErrores} />
      </div>
    </section>
  );
}
