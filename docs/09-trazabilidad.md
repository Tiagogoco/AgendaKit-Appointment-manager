# 09 · Trazabilidad

> Completa `docs/PROYECTO.md` §9 con las rutas reales de cada archivo y los resultados de las pruebas del backend (`PROYECTO.md` §10.1). Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

La matriz responde, para cada requisito: **¿en qué elemento del modelo vive, qué código lo implementa y qué prueba lo comprueba?** Las rutas son relativas a la raíz del repositorio.

**Convenciones**

- Las rutas **sin marca** existen en el repositorio y se comprobaron al escribir este documento.
- Las rutas marcadas **(Dev B, previsto)** son de las tareas del Dev B (B-03 a B-12) y todavía no existen; son las que fija `PROYECTO.md` §11.1 y `docs/tareas/DEV-B.md`. El Dev B las confirma o corrige cuando las cree.
- Las filas de RF-04 a RF-08 y de RNF-02, RNF-03 y RNF-05 **no estaban en la tabla de `PROYECTO.md` §9**; se agregaron aquí porque la tarea A-12 pide que cada RF y RNF aparezca en la matriz.

---

## 1. Matriz de requisitos

### 1.1 Requisitos funcionales

| Requisito | Elemento del modelo | Implementación | Prueba |
|---|---|---|---|
| RF-01 Consultar servicios con duración y precio | `servicios[]` | `backend/src/servicios/reservas.js` (`obtenerModelo`) · `backend/src/rutas/publico.js` · `modelado/transformaciones/aPIM.js` (Dev B, previsto) | **PV-01** · `backend/test/integracion/publico.test.js` |
| RF-02 Elegir empleado o "cualquiera disponible" | `reglas.permitirElegirEmpleado`, `empleados[].servicios` | `backend/src/servicios/disponibilidad.js` (candidatos por servicio) · `backend/src/servicios/reservas.js` (`crearCita`) · `modelado/transformaciones/aPIM.js` (Dev B, previsto: paso condicional) | **PV-02**, **PV-03** · `publico.test.js` · `backend/src/servicios/disponibilidad.test.js` |
| RF-03 Ver solo los horarios realmente disponibles | `horario`, `empleados[].horario`, `reglas` | `backend/src/servicios/disponibilidad.js` (`calcularHorarios`) · `backend/src/servicios/reservas.js` (`consultarDisponibilidad`) | **PV-04**, **PV-06** · `disponibilidad.test.js` · `publico.test.js` |
| RF-04 Registrar una cita con nombre, teléfono y correo opcional | — (dato operativo: tabla `citas`) | `backend/src/servicios/validarCita.js` · `backend/src/servicios/reservas.js` (`crearCita`) · `backend/src/modelos/citas.js` · `frontend/src/paginas/Reservar.jsx` (Dev B, previsto) | `backend/src/servicios/validarCita.test.js` · `publico.test.js` (RF-04) · **PV-05** |
| RF-05 Iniciar sesión como dueño | — (tabla `usuarios`) | `backend/src/servicios/autenticacion.js` · `backend/src/servicios/tokens.js` · `backend/src/middleware/auth.js` · `backend/src/rutas/auth.js` · `frontend/src/paginas/Login.jsx` (Dev B, previsto) | `backend/test/integracion/auth.test.js` · `backend/src/servicios/autenticacion.test.js` · `backend/src/servicios/tokens.test.js` · `backend/src/middleware/auth.test.js` |
| RF-06 Ver citas por día y por semana | — (tabla `citas`) | `backend/src/servicios/panelCitas.js` (`verCitas`) · `backend/src/rutas/panel.js` · `frontend/src/paginas/Panel.jsx` (Dev B, previsto) | `backend/test/integracion/panel.test.js` (RF-06) · `backend/src/servicios/panelCitas.test.js` |
| RF-07 Cambiar el estado de una cita | — (máquina de estados de `PROYECTO.md` §8.1) | `backend/src/servicios/transiciones.js` · `backend/src/servicios/panelCitas.js` (`cambiarEstadoDeCita`) · `frontend/src/paginas/Panel.jsx` (Dev B, previsto) | `panel.test.js` (RF-07) · `backend/src/servicios/transiciones.test.js` |
| RF-08 Editar el modelo del negocio | todo el modelo | `backend/src/servicios/panelModelo.js` · `backend/src/rutas/panel.js` · `frontend/src/paginas/Editor.jsx` (Dev B, previsto) | **PV-03** · `panel.test.js` (RF-08 / RF-09) · `backend/src/servicios/panelModelo.test.js` |
| RF-09 Validar el modelo y mostrar errores comprensibles | metamodelo + restricciones OCL | `modelado/metamodelo/agendakit-1.0.schema.json` · `modelado/validacion/validarModelo.js` · `modelado/validacion/restricciones.js` | **PV-07** · `modelado/validacion/validarModelo.test.js` · `panel.test.js` |
| RF-10 Vista previa Web y Móvil antes de publicar | `aPSM` Web y Móvil | `modelado/transformaciones/aPSM.js`, `reglas/web.js`, `reglas/movil.js` y `frontend/src/paginas/Editor.jsx` (Dev B, previsto) | **PV-08** (Dev B, B-12) |
| RF-11 Impedir dos citas activas del mismo empleado que se empalmen | RD-03 | `backend/src/db/esquema.sql` (restricción `EXCLUDE`) · `backend/src/servicios/reservas.js` (traduce `23P01` a `409 HORARIO_OCUPADO`) · `backend/src/modelos/citas.js` | **PV-05** · `publico.test.js` (PV-05 / RF-11 / RD-03) |

### 1.2 Requisitos no funcionales

| Requisito | Elemento del modelo | Implementación | Prueba |
|---|---|---|---|
| RNF-01 Usable en 360 px | Reglas R1 a R11 | `modelado/transformaciones/reglas/movil.js` y `frontend/src/render/movil/` (Dev B, previsto) | **PV-09** (Dev B, B-12) |
| RNF-02 Reservar en 5 pasos o menos | Árbol de tareas T1 (`docs/03-tareas.md`) | Flujo `Reservar` de `modelado/transformaciones/aPIM.js` (Dev B, previsto) | Tabla de consistencia de `PROYECTO.md` §10.2 (Dev B, B-12) |
| RNF-03 Accesibilidad básica | — | `frontend/src/render/` (Dev B, previsto) | Lighthouse ≥ 90 y recorrido solo con teclado (Dev B, B-12) |
| RNF-04 Un cambio en el modelo se refleja sin volver a desplegar | Intérprete en ejecución (`PROYECTO.md` §7) | `backend/src/servicios/panelModelo.js` y `backend/src/servicios/reservas.js` (el modelo publicado se lee de la base en cada petición) · cadena `aPIM → aPSM → Renderer` (Dev B, previsto) | **PV-03**, **PV-10** · `panel.test.js` · `publico.test.js` (PV-10) |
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

Corre las pruebas de `modelado` y de `backend`. Las pruebas de integración usan **PostgreSQL** y **Supertest** contra una base **aparte**:

- La base por defecto es `postgres://localhost:5432/agendakit_test`. Para usar otra, define `TEST_DATABASE_URL` (en el entorno o en `backend/.env`).
- Si la base no existe, se **crea sola**; en cada archivo de pruebas se **borra y recrea el esquema** a partir de `backend/src/db/esquema.sql`.
- **Candado de seguridad:** como las pruebas borran todo el contenido de su base, solo aceptan bases cuyo nombre contiene `test`. Con otro nombre se niegan a correr.
- Los archivos de integración se ejecutan uno tras otro (`--test-concurrency=1`) porque comparten la base.
- El reloj de la API se inyecta (`crearApp({ reloj })`), así que las pruebas fijan "ahora" en `2026-12-01 09:00` (hora de México) y no dependen del día en que se ejecutan.

---

## 3. Resultados de las pruebas del backend (PV-01 a PV-07 y PV-10)

Los casos PV-08 y PV-09 son del Dev B (`docs/tareas/DEV-B.md`, B-12). Los demás se ejecutan aquí **por la API**; la parte de interfaz de PV-01, PV-02, PV-03 y PV-10 (lo que se ve en pantalla) la comprueba el Dev B en B-12.

Resultado de la última ejecución (28 de noviembre de 2026): **242 pruebas, 242 pasan**: 30 de `modelado` y 212 de `backend` (58 de integración con base de datos).

| Caso | Qué se comprueba por la API | Pruebas (en `backend/test/integracion/` salvo que se indique) | Resultado |
|---|---|---|---|
| **PV-01** Abrir la página de la barbería | `GET /api/n/barberia-el-filo/modelo` devuelve los 3 servicios con nombre, duración y precio | `publico.test.js`: "PV-01: el modelo de la barbería trae los 3 servicios con duración y precio" | Pasa |
| **PV-02** Elegir "Corte + barba" | Solo Luis ofrece el servicio: todos los horarios traen `["luis"]` y Ana es rechazada con `422` | `publico.test.js`: las 3 pruebas de "PV-02 / RF-02" | Pasa |
| **PV-03** Publicar con `permitirElegirEmpleado: false` | `PUT /api/panel/modelo` responde `200`, y `GET /api/n/:slug/modelo` ya devuelve el modelo nuevo sin tocar código | `panel.test.js`: "PV-03: desactivar \"elegir empleado\" y publicar cambia el modelo público sin tocar código" | Pasa (el paso "Empleado" desaparece de la interfaz: Dev B) |
| **PV-04** Ana el sábado | Horarios de 09:00 a 13:30 (19 horarios) con un servicio de 30 min | `publico.test.js`: "PV-04: Ana el sábado…" · `backend/src/servicios/disponibilidad.test.js`: "PV-04: Ana, sábado, corte de 30 min" | Pasa |
| **PV-05** Dos clientes, mismo horario | De dos peticiones simultáneas, una da `201` y la otra `409 HORARIO_OCUPADO`; con 5 peticiones solo una se registra; con "cualquiera disponible" y 2 empleados libres, 3 peticiones dan 2 citas con empleados distintos; la base rechaza el empalme (`23P01`) | `publico.test.js`: las 3 pruebas "PV-05:", la de empalme parcial y "la base de datos rechaza citas activas empalmadas…" · `npm run pv05 --workspace backend` (script de A-08) | Pasa |
| **PV-06** Reservar con 1 hora de anticipación | Con la anticipación mínima de 2 h, el horario no se ofrece y reservarlo da `422`; con 2 h se acepta | `publico.test.js`: las 2 pruebas de "PV-06" | Pasa |
| **PV-07** `duracionMin: 20` | `PUT /api/panel/modelo` da `422 MODELO_INVALIDO` con `regla: "duracionValida"`, `ruta: "servicios[0].duracionMin"` y el mensaje completo; el modelo guardado no cambia | `panel.test.js`: "PV-07: duracionMin 20 da 422…" · `modelado/validacion/validarModelo.test.js`: "duracionValida: PV-07…" | Pasa |
| **PV-10** Cargar el modelo del consultorio | Misma API, otro modelo: servicios, reglas y horarios distintos; la disponibilidad respeta el intervalo de 30 min y el horario propio del Dr. Torres; las citas de un negocio no aparecen en el otro | `publico.test.js`: las 3 pruebas de "PV-10 / RNF-04" | Pasa (la página distinta en pantalla: Dev B) |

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

## 4. Pendiente para completar el documento

- [ ] Confirmar o corregir las rutas marcadas (Dev B, previsto) cuando existan los archivos de B-03 a B-12.
- [ ] Agregar los resultados de PV-08 y PV-09, y la parte de interfaz de PV-01, PV-02, PV-03 y PV-10, en `docs/10-validacion.md` (Dev B, B-12) y enlazarlos desde la matriz.
- [ ] Revisar la matriz una vez que `docs/10-validacion.md` exista, para que cada requisito apunte a la prueba definitiva.
