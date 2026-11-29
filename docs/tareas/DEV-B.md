# Dev B — Transformaciones y frontend

**Responsable de:** las transformaciones M2M (`aPIM`, `aPSM`), las reglas Web y Móvil, el `Renderer`, todas las páginas del frontend y las secciones de documentación §5, §6, §7, §8 y §10.

**Carpetas:** `modelado/transformaciones/`, `frontend/`, `docs/05-*`, `06-*`, `07-*`, `08-*`, `10-*`.

**Contratos que produces:** C3, C4. **Contratos que consumes:** C1, C2, C5, C6 (ver `docs/CONTRATOS.md`).

**Mientras la API no esté lista (hasta A-08):** trabaja con `modelado/ejemplos/*.json` y un archivo `frontend/src/api/mock.js` que devuelva respuestas con la forma exacta de C5. Cambiar de mock a API real debe ser cambiar una sola variable (`VITE_USAR_MOCK=false`).

---

## Resumen

| ID | Tarea | Hito | Depende de | Días |
|---|---|---|---|---|
| B-01 | Frontend base, rutas y cliente de API | H0 | — | 0.5 |
| B-02 | Bocetos Web y Móvil del flujo de reservación | H1 | — | 0.5 |
| B-03 | `aPIM`: modelo → PIM | H1 | A-05 (o el ejemplo de PROYECTO.md) | 1 |
| B-04 | `aPSM` + reglas Web (R1–R8) + `Renderer` | H1 | B-03 | 1 |
| B-05 | Reglas Móvil (R1–R8) + detección de plataforma | H1 | B-04 | 1 |
| B-06 | Página de reservación completa | H1 | B-05, A-08 | 1 |
| B-07 | Docs: PIM y transformaciones | H1 | B-05 | 0.5 |
| B-08 | Login y layout del panel | H2 | A-09 | 0.5 |
| B-09 | Panel de citas (R9–R12) | H2 | B-08, A-10 | 1 |
| B-10 | Editor del modelo con vista previa doble | H2 | B-05, A-11 | 1.5 |
| B-11 | Docs: intérprete y estados | H2 | B-10 | 0.5 |
| B-12 | Validación: usabilidad, accesibilidad, consistencia | H3 | B-06, B-09, B-10 | 1 |

---

## B-01 · Frontend base, rutas y cliente de API

**Referencia:** `PROYECTO.md` §11.1

Hacer:
- `frontend/` con Vite + React + React Router.
- Rutas: `/n/:slug` (reservación), `/panel/login`, `/panel` (citas), `/panel/editor`.
- `src/api/cliente.js`: `fetch` con base `/api`, agrega el token si existe, y convierte las respuestas de error en un objeto con `codigo` y `mensaje` (formato C6).
- `src/api/mock.js` con respuestas que sigan C5, activado con `VITE_USAR_MOCK=true`.
- Proxy de Vite hacia `http://localhost:3001` para `/api`.
- Estilos base: variables CSS, incluida `--color-primario` (la llena el modelo).

Listo cuando:
- [ ] `npm run dev` en la raíz abre el frontend y las cuatro rutas cargan (aunque estén vacías).
- [ ] Con el mock activo, `GET /n/barberia-el-filo/modelo` devuelve el ejemplo.

## B-02 · Bocetos Web y Móvil del flujo de reservación

**Referencia:** `PROYECTO.md` §5.2, §6.1

Hacer:
- Bocetos (Figma, Excalidraw o papel escaneado) de los 5 pasos del flujo en 1440 px y en 360 px.
- Marcar en cada boceto qué regla R aplica.
- Guardarlos en `docs/diagramas/bocetos/`.

Listo cuando:
- [ ] Los dos juegos de bocetos muestran las mismas tareas con representaciones distintas.

## B-03 · `aPIM`: modelo → PIM

**Referencia:** `PROYECTO.md` §5 · `CONTRATOS.md` C1, C3

Hacer:
- `modelado/transformaciones/aPIM.js`: `aPIM(modelo, contexto)` devuelve el árbol `Flujo "Reservar"` de §5.2.
- El paso "Empleado" solo existe si `reglas.permitirElegirEmpleado` es `true`.
- Las opciones del paso "Empleado" son solo los empleados que ofrecen el servicio elegido (`contexto.servicioId`), más "Cualquiera disponible".
- `SeleccionFecha` calcula `min`, `max` y `diasHabiles` a partir de `reglas` y `horario`.
- Función pura, sin React ni `fetch`.
- Pruebas: con el modelo de la barbería y con el del consultorio.

Listo cuando:
- [ ] Con `permitirElegirEmpleado: false` el árbol no tiene el paso "Empleado".
- [ ] Con `servicioId: "completo"` el paso "Empleado" solo ofrece a Luis (PV-02).
- [ ] Los nodos cumplen exactamente C3.

## B-04 · `aPSM` + reglas Web + `Renderer`

**Referencia:** `PROYECTO.md` §6, §7 · `CONTRATOS.md` C4

Hacer:
- `modelado/transformaciones/aPSM.js` con el registro de reglas (§6.3).
- `modelado/transformaciones/reglas/web.js`: R1–R8 para escritorio.
- `frontend/src/render/web/`: un componente React por cada `componente` que produzcan las reglas Web (stepper horizontal, rejilla de tarjetas, calendario mensual, rejilla de chips, formulario de 2 columnas, panel de resumen lateral, etc.).
- `frontend/src/render/Renderer.jsx`: recibe un `NodoPSM`, busca el componente en el catálogo de la plataforma y lo renderiza con sus hijos. Si el componente no existe, muestra un aviso visible (no se rompe la página).
- Mecanismo para que los componentes informen las elecciones del usuario (un `onCambio(campo, valor)` que actualiza el `contexto` y vuelve a ejecutar `aPIM`).

Listo cuando:
- [ ] El flujo de reservación de la barbería se ve completo en escritorio, con datos del modelo.
- [ ] Prueba de `aPSM`: un tipo PIM sin regla lanza `Sin regla web para <tipo>`.

## B-05 · Reglas Móvil + detección de plataforma

**Referencia:** `PROYECTO.md` §6.1

Hacer:
- `modelado/transformaciones/reglas/movil.js`: R1–R8 para móvil.
- `frontend/src/render/movil/`: flujo de una pantalla por paso con barra de progreso y botón "Atrás", lista vertical, tira de días, chips en 2 columnas (área táctil ≥ 44 px), formulario de 1 columna con `type="tel"` y `type="email"`, resumen en hoja inferior colapsable, botón primario fijo abajo.
- `frontend/src/hooks/usePlataforma.js`: devuelve `"movil"` si el ancho es menor a 768 px y se actualiza al cambiar el tamaño de la ventana.
- Permitir forzar la plataforma con un prop (lo usa el editor en B-10).

Listo cuando:
- [ ] El mismo modelo se ve como Web en 1440 px y como Móvil en 360 px, sin cambios en el código de la página.
- [ ] La tabla R1–R8 de §6.1 se cumple en ambas plataformas.

## B-06 · Página de reservación completa

**Referencia:** `PROYECTO.md` §8.2 · `CONTRATOS.md` C5, C6

Hacer:
- `paginas/Reservar.jsx`: carga el modelo por `slug`, ejecuta la cadena `aPIM → aPSM → Renderer` y aplica `colorPrimario`.
- `SeleccionHorario` consulta `GET /disponibilidad` cuando cambian servicio, empleado o fecha.
- Validación de los datos del cliente en el navegador (mismas reglas que el backend).
- Al confirmar: `POST /citas`. Manejar los estados de §8.2:
  - `422` → mensajes junto a cada campo, se conserva todo.
  - `409 HORARIO_OCUPADO` → volver al paso "Horario" con el mensaje, conservando servicio, empleado y datos del cliente.
  - `201` → mensaje de éxito con fecha, hora y empleado.
- Estados de carga y de "sin horarios disponibles ese día".

Listo cuando:
- [ ] Se reserva una cita real contra la API en escritorio y en móvil (**hito H1**).
- [ ] Simulando un 409, el usuario no pierde sus datos.

## B-07 · Docs: PIM y transformaciones

**Referencia:** `PROYECTO.md` §5, §6

Hacer:
- `docs/05-pim.md`: niveles Camaleón, vocabulario de interactores, PIM del flujo (con un ejemplo real del árbol que genera `aPIM`).
- `docs/06-transformaciones.md`: formalización T_PIM, T_Web y T_Movil, tabla R1–R12 con decisión conservar/transformar/reemplazar, capturas Web y Móvil lado a lado por regla, y qué se preserva contra la pérdida semántica.

Listo cuando:
- [ ] Cada regla tiene su captura en ambas plataformas.

## B-08 · Login y layout del panel

Hacer:
- `paginas/Login.jsx`: formulario, guarda el token (en `localStorage`, dentro de `try/catch`) y redirige a `/panel`.
- Ruta protegida: sin token → `/panel/login`. Ante un `401`, cerrar sesión y redirigir.
- Layout del panel con `Navegacion` (R10: barra lateral en Web, pestañas inferiores en Móvil) usando el mismo `aPSM`.

Listo cuando:
- [ ] Login y logout funcionan; las rutas del panel están protegidas.

## B-09 · Panel de citas

**Referencia:** `PROYECTO.md` §6.1 (R9–R12), §8.1

Hacer:
- Vista **día**: `ListaDatos` → tabla en Web (R9), tarjetas en Móvil.
- Vista **semana**: rejilla semana × horas en Web; en Móvil, agenda por día con selector de día (**R12, el caso sin equivalencia directa**).
- Acciones por cita según su estado (solo los botones de las transiciones permitidas en §8.1).
- Cancelar pide confirmación: modal en Web, hoja a pantalla completa en Móvil (R11).
- El estado se ve con texto e ícono, no solo con color.

Listo cuando:
- [ ] Se confirma, cancela y completa una cita y la lista se actualiza.
- [ ] En 360 px la vista semana se convierte en agenda por día.

## B-10 · Editor del modelo con vista previa doble

**Referencia:** `PROYECTO.md` §8.3 · `CONTRATOS.md` C2, C5

Hacer:
- `paginas/Editor.jsx` con dos zonas: edición a la izquierda, vista previa a la derecha.
- Edición con formularios para: datos del negocio, servicios (agregar, editar, quitar), empleados (con sus servicios y horario propio), horario general, reglas y presentación. Una pestaña "JSON" muestra el modelo como texto editable (la segunda sintaxis concreta).
- En cada cambio: `validarModelo` (importado de `@agendakit/modelado`) y lista de errores con su `ruta`, que lleva al campo correspondiente.
- Vista previa: **dos marcos lado a lado**, uno con plataforma forzada `web` y otro `movil` (el móvil en un contenedor de 360 px). Si el modelo es inválido, muestran la última versión válida.
- Botón "Publicar": deshabilitado si hay errores; llama a `PUT /panel/modelo`; maneja `422` y `409 VERSION_DESACTUALIZADA` (ofrecer recargar).

Listo cuando:
- [ ] PV-03: desactivar "elegir empleado" y publicar hace que el paso desaparezca en `/n/:slug`.
- [ ] PV-07: `duracionMin: 20` muestra el error `duracionValida` y bloquea "Publicar".
- [ ] PV-08: cambiar el color actualiza las dos vistas previas al instante (**hito H2**).

## B-11 · Docs: intérprete y estados

**Referencia:** `PROYECTO.md` §7, §8

Hacer:
- `docs/07-interprete.md`: cadena completa, correspondencia con la Unidad 4 (editores, intérpretes, máquinas de transformación, render), y la justificación de interpretar en lugar de generar código (M2T como trabajo futuro).
- `docs/08-interaccion.md`: los tres diagramas de estados (cita, reservación, editor) con su tabla de errores y recuperación, y capturas de cada mensaje de error real.

Listo cuando:
- [ ] Cada transición del diagrama tiene un comportamiento visible en la app.

## B-12 · Validación: usabilidad, accesibilidad y consistencia

**Referencia:** `PROYECTO.md` §10

Hacer:
- PV-08 y PV-09.
- Prueba de usabilidad con 3–5 compañeros: tiempo para reservar y errores. Registrar resultados.
- Lighthouse (meta ≥ 90 en accesibilidad) en la página de reservación, en Web y en Móvil; recorrido completo solo con teclado.
- Tabla de consistencia: T1, T2 y T3 en Web vs. Móvil (¿se completan? ¿cuántos pasos?).
- `docs/10-validacion.md` con todos los resultados y capturas.

Listo cuando:
- [ ] Las seis dimensiones de §10.2 tienen evidencia.
- [ ] Los problemas encontrados están corregidos o anotados como trabajo futuro.
