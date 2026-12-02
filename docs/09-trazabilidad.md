# 09 · Trazabilidad

> Completa `docs/PROYECTO.md` §9 con las rutas reales de cada archivo y los resultados de las pruebas (`PROYECTO.md` §10.1). Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

La matriz responde, para cada requisito: **¿en qué elemento del modelo vive, qué código lo implementa y qué prueba lo comprueba?** Las rutas son relativas a la raíz del repositorio.

![Cadena de trazabilidad: requisito, elemento del modelo, implementación y prueba](diagramas/trazabilidad-cadena.svg)

*Fuente: `diagramas/trazabilidad-cadena.mmd`*

**Convenciones**

- Todas las rutas existen en el repositorio y se comprobaron con un script al escribir este documento.
- Los nombres de las pruebas citadas entre comillas existen tal cual en los archivos.
- Cada RF y cada RNF del CIM tiene su fila; las reglas del dominio están en §1.3.

---

## 1. Matriz de requisitos

### 1.1 Requisitos funcionales

| Requisito | Elemento del modelo | Implementación | Prueba |
|---|---|---|---|
| RF-01 Consultar servicios con duración y precio | `servicios[]` | `backend/src/servicios/reservas.js` (`obtenerModelo`) · `backend/src/rutas/publico.js` · `modelado/transformaciones/aPIM.js` (paso "Servicio") | **PV-01** · `backend/test/integracion/publico.test.js` · `modelado/transformaciones/pruebas/aPIM.test.js` |
| RF-02 Elegir empleado o "cualquiera disponible" | `reglas.permitirElegirEmpleado`, `empleados[].servicios` | `backend/src/servicios/disponibilidad.js` (candidatos por servicio) · `backend/src/servicios/reservas.js` (`crearCita`) · `modelado/transformaciones/aPIM.js` (paso "Empleado" condicional) | **PV-02**, **PV-03** · `publico.test.js` · `backend/src/servicios/disponibilidad.test.js` · `aPIM.test.js` |
| RF-03 Ver solo los horarios realmente disponibles | `horario`, `empleados[].horario`, `reglas` | `backend/src/servicios/disponibilidad.js` (`calcularHorarios`) · `backend/src/servicios/reservas.js` (`consultarDisponibilidad`) | **PV-04**, **PV-06** · `disponibilidad.test.js` · `publico.test.js` |
| RF-04 Registrar una cita con nombre, teléfono y correo opcional | — (dato operativo: tabla `citas`) | `backend/src/servicios/validarCita.js` · `backend/src/servicios/reservas.js` (`crearCita`) · `backend/src/modelos/citas.js` · `frontend/src/reservacion/FlujoReservacion.jsx` · `frontend/src/render/validacion.js` (validación en el navegador) | `backend/src/servicios/validarCita.test.js` · `publico.test.js` (RF-04) · `frontend/src/render/validacion.test.js` · **PV-05** |
| RF-05 Iniciar sesión como dueño | — (tabla `usuarios`) | `backend/src/servicios/autenticacion.js` · `backend/src/servicios/tokens.js` · `backend/src/middleware/auth.js` · `backend/src/rutas/auth.js` · `frontend/src/paginas/Login.jsx` · `frontend/src/api/cliente.js` (sesión y cierre ante un 401) | `backend/test/integracion/auth.test.js` · `backend/src/servicios/autenticacion.test.js` · `backend/src/servicios/tokens.test.js` · `backend/src/middleware/auth.test.js` |
| RF-06 Ver citas por día y por semana | — (tabla `citas`) | `backend/src/servicios/panelCitas.js` (`verCitas`) · `backend/src/rutas/panel.js` · `frontend/src/paginas/Panel.jsx` · `frontend/src/panel/citas.js` · `modelado/transformaciones/aPIMPanel.js` (R9 y R12) | `backend/test/integracion/panel.test.js` (RF-06) · `backend/src/servicios/panelCitas.test.js` · `frontend/src/panel/citas.test.js` · `modelado/transformaciones/pruebas/aPIMPanel.test.js` |
| RF-07 Cambiar el estado de una cita | — (máquina de estados de `PROYECTO.md` §8.1) | `backend/src/servicios/transiciones.js` · `backend/src/servicios/panelCitas.js` (`cambiarEstadoDeCita`) · `frontend/src/paginas/Panel.jsx` · `modelado/transformaciones/aPIMPanel.js` (`TRANSICIONES` y `accionesPermitidas`: solo se ofrecen los botones permitidos) | `panel.test.js` (RF-07) · `backend/src/servicios/transiciones.test.js` · `aPIMPanel.test.js` |
| RF-08 Editar el modelo del negocio | todo el modelo | `backend/src/servicios/panelModelo.js` · `backend/src/rutas/panel.js` · `frontend/src/paginas/Editor.jsx` · `frontend/src/editor/Formularios.jsx` · `frontend/src/editor/rutas.js` | **PV-03** · `panel.test.js` (RF-08 / RF-09) · `backend/src/servicios/panelModelo.test.js` · `frontend/src/editor/rutas.test.js` |
| RF-09 Validar el modelo y mostrar errores comprensibles | metamodelo + restricciones OCL | `modelado/metamodelo/agendakit-1.0.schema.json` · `modelado/validacion/validarModelo.js` · `modelado/validacion/restricciones.js` · `frontend/src/paginas/Editor.jsx` (valida en cada cambio con `validarModelo` y enlaza cada error a su campo) | **PV-07** · `modelado/validacion/validarModelo.test.js` · `panel.test.js` |
| RF-10 Vista previa Web y Móvil antes de publicar | `aPSM` Web y Móvil | `modelado/transformaciones/aPSM.js`, `reglas/web.js`, `reglas/movil.js` · `frontend/src/editor/VistaPrevia.jsx` (dos marcos con la plataforma forzada) · `frontend/src/paginas/Editor.jsx` | **PV-08** · `modelado/transformaciones/pruebas/aPSM.test.js` · `frontend/src/estilos/color.test.js` · `docs/10-validacion.md` §10.1 |
| RF-11 Impedir dos citas activas del mismo empleado que se empalmen | RD-03 | `backend/src/db/esquema.sql` (restricción `EXCLUDE`) · `backend/src/servicios/reservas.js` (traduce `23P01` a `409 HORARIO_OCUPADO`) · `backend/src/modelos/citas.js` | **PV-05** · `publico.test.js` (PV-05 / RF-11 / RD-03) |

### 1.2 Requisitos no funcionales

| Requisito | Elemento del modelo | Implementación | Prueba |
|---|---|---|---|
| RNF-01 Usable en 360 px | Reglas R1 a R11 | `modelado/transformaciones/reglas/movil.js` · `frontend/src/render/movil/` · `frontend/src/hooks/usePlataforma.js` (menos de 768 px es Móvil) | **PV-09** · `docs/10-validacion.md` §10.1 y §10.4 |
| RNF-02 Reservar en 5 pasos o menos | Árbol de tareas T1 (`docs/03-tareas.md`) | Flujo `Reservar` de `modelado/transformaciones/aPIM.js` | Tabla de consistencia de `docs/10-validacion.md` §10.4 (T1: 5 pasos en Web y en Móvil, 4 sin el paso Empleado) |
| RNF-03 Accesibilidad básica | — | `frontend/src/render/` · `frontend/src/estilos/` (tema con contraste medido) | `docs/10-validacion.md` §10.3 (Lighthouse por estado y recorrido solo con teclado) · evidencia en `docs/validacion/lighthouse-accesibilidad-por-estado.json`, `docs/validacion/lighthouse-reservacion.json` y `docs/validacion/recorrido-teclado.txt` · `frontend/src/estilos/color.test.js` |
| RNF-04 Un cambio en el modelo se refleja sin volver a desplegar | Intérprete en ejecución (`PROYECTO.md` §7) | `backend/src/servicios/panelModelo.js` y `backend/src/servicios/reservas.js` (el modelo publicado se lee de la base en cada petición) · cadena `aPIM → aPSM → Renderer` (`frontend/src/reservacion/FlujoReservacion.jsx`, `frontend/src/render/Renderer.jsx`) | **PV-03**, **PV-10** · `panel.test.js` · `publico.test.js` (PV-10) · `aPIM.test.js` |
| RNF-05 Los errores dicen qué pasó y cómo corregirlo | Mensajes de C2 y C6 | `modelado/validacion/validarModelo.js` · `modelado/validacion/restricciones.js` · `backend/src/servicios/validarCita.js` · `backend/src/middleware/errores.js` | **PV-07** · `modelado/validacion/validarModelo.test.js` · `validarCita.test.js` |

### 1.3 Reglas del dominio

| Regla | Dónde se hace cumplir | Prueba |
|---|---|---|
| RD-01 Solo un empleado que ofrezca el servicio | `backend/src/servicios/disponibilidad.js` · `backend/src/servicios/reservas.js` | **PV-02** · `publico.test.js` |
| RD-02 La cita cabe en el horario del empleado (o del general) | `backend/src/servicios/disponibilidad.js` | **PV-04** · `disponibilidad.test.js` |
| RD-03 Sin empalmes de citas activas | `backend/src/db/esquema.sql` (`EXCLUDE`) | **PV-05** · `publico.test.js` |
| RD-04 No en el pasado ni con menos de `anticipacionMinHoras` | `backend/src/servicios/disponibilidad.js` | **PV-06** · `publico.test.js` |
| RD-05 No más allá de `diasMaxAdelanto` | `backend/src/servicios/disponibilidad.js` | `disponibilidad.test.js` · `publico.test.js` |
| RD-06 `fin = inicio + duracionMin` | `backend/src/servicios/reservas.js` (`crearCita`) | `publico.test.js` (RF-04 / RD-01 / RD-06) |

---

## 2. Cómo se ejecutan las pruebas

```bash
npm test
```

Corre las pruebas de `modelado` (validador y transformaciones), de `backend` y de `frontend`. Las de `modelado` y `frontend` no necesitan base de datos. Las pruebas de integración del backend usan **PostgreSQL** y **Supertest** contra una base **aparte**:

- La base por defecto es `postgres://localhost:5432/agendakit_test`. Para usar otra, define `TEST_DATABASE_URL` (en el entorno o en `backend/.env`).
- Si la base no existe, se **crea sola**; en cada archivo de pruebas se **borra y recrea el esquema** a partir de `backend/src/db/esquema.sql`.
- **Candado de seguridad:** como las pruebas borran todo el contenido de su base, solo aceptan bases cuyo nombre contiene `test`. Con otro nombre se niegan a correr.
- Los archivos de integración se ejecutan uno tras otro (`--test-concurrency=1`) porque comparten la base.
- El reloj de la API se inyecta (`crearApp({ reloj })`), así que las pruebas fijan "ahora" en `2026-12-01 09:00` (hora de México) y no dependen del día en que se ejecutan.

---

## 3. Resultados de las pruebas (PV-01 a PV-10)

Los casos PV-01 a PV-07 y PV-10 se ejecutan **por la API** (esta sección). PV-08 y PV-09 son del Dev B y están en `docs/10-validacion.md` §10.1; la parte de interfaz de los demás está en §3.3.

Resultado de la última ejecución (29 de noviembre de 2026, sobre `main` con las 26 PR fusionadas y el cambio de C3 del #55, en Node 20): **335 pruebas, 335 pasan**: 77 de `modelado` (30 del validador y 47 de las transformaciones), 235 de `backend` (58 de integración con base de datos) y 23 de `frontend`.

| Caso | Qué se comprueba por la API | Pruebas (en `backend/test/integracion/` salvo que se indique) | Resultado |
|---|---|---|---|
| **PV-01** Abrir la página de la barbería | `GET /api/n/barberia-el-filo/modelo` devuelve los 3 servicios con nombre, duración y precio | `publico.test.js`: "PV-01: el modelo de la barbería trae los 3 servicios con duración y precio" | Pasa |
| **PV-02** Elegir "Corte + barba" | Solo Luis ofrece el servicio: todos los horarios traen `["luis"]` y Ana es rechazada con `422` | `publico.test.js`: las 3 pruebas de "PV-02 / RF-02" | Pasa |
| **PV-03** Publicar con `permitirElegirEmpleado: false` | `PUT /api/panel/modelo` responde `200`, y `GET /api/n/:slug/modelo` ya devuelve el modelo nuevo sin tocar código | `panel.test.js`: "PV-03: desactivar \"elegir empleado\" y publicar cambia el modelo público sin tocar código" | Pasa (interfaz: §3.3) |
| **PV-04** Ana el sábado | Horarios de 09:00 a 13:30 (19 horarios) con un servicio de 30 min | `publico.test.js`: "PV-04: Ana el sábado…" · `backend/src/servicios/disponibilidad.test.js`: "PV-04: Ana, sábado, corte de 30 min" | Pasa |
| **PV-05** Dos clientes, mismo horario | De dos peticiones simultáneas, una da `201` y la otra `409 HORARIO_OCUPADO`; con 5 peticiones solo una se registra; con "cualquiera disponible" y 2 empleados libres, 3 peticiones dan 2 citas con empleados distintos; la base rechaza el empalme (`23P01`) | `publico.test.js`: las 3 pruebas "PV-05:", la de empalme parcial y "la base de datos rechaza citas activas empalmadas…" · `npm run pv05 --workspace backend` (script de A-08) | Pasa |
| **PV-06** Reservar con 1 hora de anticipación | Con la anticipación mínima de 2 h, el horario no se ofrece y reservarlo da `422`; con 2 h se acepta | `publico.test.js`: las 2 pruebas de "PV-06" | Pasa |
| **PV-07** `duracionMin: 20` | `PUT /api/panel/modelo` da `422 MODELO_INVALIDO` con `regla: "duracionValida"`, `ruta: "servicios[0].duracionMin"` y el mensaje completo; el modelo guardado no cambia | `panel.test.js`: "PV-07: duracionMin 20 da 422…" · `modelado/validacion/validarModelo.test.js`: "duracionValida: PV-07…" | Pasa |
| **PV-10** Cargar el modelo del consultorio | Misma API, otro modelo: servicios, reglas y horarios distintos; la disponibilidad respeta el intervalo de 30 min y el horario propio del Dr. Torres; las citas de un negocio no aparecen en el otro | `publico.test.js`: las 3 pruebas de "PV-10 / RNF-04" | Pasa (interfaz: §3.3) |

### 3.1 Otras pruebas de integración (sin caso PV propio)

| Tema | Requisito | Archivo |
|---|---|---|
| Login, expiración del token (8 h), rutas del panel protegidas, tokens alterados o vencidos | RF-05 | `backend/test/integracion/auth.test.js` |
| Listado de citas por rango y por día, orden, aislamiento entre negocios | RF-06 | `backend/test/integracion/panel.test.js` |
| Transiciones permitidas y no permitidas (`409`), cita ajena (`404`), cancelar libera el horario, cambios simultáneos | RF-07, RD-03 | `backend/test/integracion/panel.test.js` |
| Bloqueo optimista del modelo (`409`), `negocio.id` inmutable, publicaciones simultáneas, aislamiento entre dueños | RF-08 | `backend/test/integracion/panel.test.js` |

### 3.2 Evidencia de que las pruebas detectan fallos

Se introdujeron errores a propósito, se comprobó que las pruebas fallaran y se revirtieron:

| Error introducido | Pruebas que fallaron |
|---|---|
| Quitar la restricción `EXCLUDE` de `esquema.sql` | 3: las dos de PV-05 con varias peticiones y la de empalme en la base |
| Hacer que buscar una cita no filtre por negocio | 1: "un dueño no puede modificar citas de otro negocio" |

---

### 3.3 Parte de interfaz y casos del Dev B

Lo que cada caso comprueba **fuera de la API**: a nivel del PIM (pruebas de `aPIM` y de color, que corren con `npm test`) y en pantalla (evidencia en `docs/10-validacion.md`).

| Caso | A nivel del PIM o del código | En pantalla |
|---|---|---|
| **PV-01** | `modelado/transformaciones/pruebas/aPIM.test.js`: "el paso \"Servicio\" ofrece los 3 servicios con duración y precio (PV-01)" | `docs/10-validacion.md` §10.4: T1 se completa en Web y en Móvil (sin captura dedicada de las opciones) |
| **PV-02** | `aPIM.test.js`: "con servicioId \"completo\" el paso \"Empleado\" solo ofrece a Luis (PV-02)" | Igual que PV-01 |
| **PV-03** | `aPIM.test.js`: "con permitirElegirEmpleado: false no hay paso \"Empleado\" (PV-03)" | `docs/10-validacion.md` §10.4: sin `permitirElegirEmpleado` el flujo tiene 4 pasos en las dos plataformas |
| **PV-08** | `frontend/src/estilos/color.test.js`: "dos colores distintos siguen dando acentos distintos (PV-08)" | `docs/10-validacion.md` §10.1: el color cambia en los dos marcos de la vista previa en el mismo cambio y, tras publicar, en la página pública. Pasa |
| **PV-09** | — | `docs/10-validacion.md` §10.1 y §10.4: T1 se completa en 360 y 1440 px, con ratón y solo con teclado. Pasa |
| **PV-10** | `aPIM.test.js`: "la misma función produce una página distinta para cada negocio (PV-10)" | Sin evidencia dedicada en `docs/10-validacion.md` (no hay captura de la página del consultorio) |

---

## 4. Limitaciones conocidas

- **Evidencia en pantalla de PV-01, PV-02, PV-03 y PV-10.** Estos casos se comprueban con pruebas automáticas y a nivel del PIM (`docs/05-pim.md` §5.3), y en pantalla a través de la consistencia de T1 (`docs/10-validacion.md` §10.4); no tienen una captura dedicada.
- **Prueba de usabilidad con 3 a 5 compañeros** (`docs/10-validacion.md` §10.2): el protocolo está listo, pero no se aplicó antes de la entrega.
- **Mediciones contra el mock.** Lighthouse, el rendimiento y el recorrido con teclado se hicieron con el mock de la API (`docs/10-validacion.md` §10.7, problema 11). Los endpoints reales (A-08 a A-11) ya existen y el frontend funciona con ellos, pero las mediciones no se repitieron.
- **Pruebas automáticas del frontend.** Cubren solo lógica pura con `node:test` (flujo, validación, rutas del editor, citas, color y foco). El login, el panel y el editor se verificaron en el navegador, sin pruebas automáticas de componentes.
- La matriz se mantiene a mano: hay que actualizarla cuando se agreguen o muevan archivos.
