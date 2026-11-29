# Dev A — Modelado y backend

**Responsable de:** el metamodelo, la validación, los modelos de ejemplo, la base de datos, la API y las secciones de documentación §1, §2, §3, §4 y §9.

**Carpetas:** `modelado/metamodelo/`, `modelado/validacion/`, `modelado/ejemplos/`, `backend/`, `docs/01-*`, `02-*`, `03-*`, `04-*`, `09-*`.

**Contratos que produces:** C1, C2, C5, C6 (ver `docs/CONTRATOS.md`). El Dev B depende de ellos; si algo no cuadra, abre un PR de contrato antes de cambiar el código.

---

## Resumen

| ID | Tarea | Hito | Depende de | Días |
|---|---|---|---|---|
| A-01 | Monorepo, backend base y base de datos | H0 | — | 0.5 |
| A-02 | Docs: alcance, CIM, dominio y tareas | H1 | — | 1 |
| A-03 | Metamodelo en JSON Schema | H1 | A-01 | 0.5 |
| A-04 | Validador semántico (restricciones OCL) | H1 | A-03 | 1 |
| A-05 | Modelos de ejemplo y seed | H1 | A-03 | 0.5 |
| A-06 | Docs: DSL (metamodelo, OCL, sintaxis, semántica) | H1 | A-04 | 0.5 |
| A-07 | Cálculo de disponibilidad | H1 | A-05 | 1 |
| A-08 | Endpoints públicos | H1 | A-07 | 1 |
| A-09 | Login y middleware JWT | H2 | A-01 | 0.5 |
| A-10 | Endpoints del panel (citas) | H2 | A-09 | 0.5 |
| A-11 | Endpoints del modelo (editor) | H2 | A-04, A-09 | 0.5 |
| A-12 | Pruebas del backend y matriz de trazabilidad | H3 | A-08, A-10, A-11 | 1 |
| A-13 | Despliegue | H3 | A-12 | 0.5 |

---

## A-01 · Monorepo, backend base y base de datos

**Referencia:** `PROYECTO.md` §11.1, §11.2 · `README.md`

Hacer:
- `package.json` raíz con workspaces `["modelado", "backend", "frontend"]` y los scripts del README (`dev`, `db:init`, `db:seed`, `test`, `validar`). `dev` usa `concurrently`.
- Paquete `modelado` con `package.json` (`"name": "@agendakit/modelado"`, `"type": "module"`).
- `backend/` con Express, `cors`, `pg`, `dotenv`. `app.js` expone `GET /api/salud` → `{ "ok": true }`.
- `backend/src/db/esquema.sql` copiado de `PROYECTO.md` §11.2 y `pool.js`.
- `backend/.env.example`.
- Middleware de errores que responde con el formato C6.
- Prettier, ESLint y `.gitignore`.

Listo cuando:
- [ ] `npm install` en la raíz instala todo.
- [ ] `npm run db:init` crea las tablas sin errores.
- [ ] `GET /api/salud` responde 200.
- [ ] Una ruta inexistente responde 404 con el formato C6.

## A-02 · Docs: alcance, CIM, dominio y tareas

**Referencia:** `PROYECTO.md` §0–§3

Hacer:
- `docs/01-cim.md`: problema, actores, RF, RNF (se puede partir de `PROYECTO.md` y ampliarlo).
- `docs/02-dominio.md`: diagrama de clases (exportado en `docs/diagramas/`) + reglas RD-01…RD-06.
- `docs/03-tareas.md`: árboles T1, T2 y T3 dibujados en **CTTE** (o la herramienta que pida el profesor), con imagen y archivo fuente.

Listo cuando:
- [ ] Las tres secciones existen y tienen sus diagramas exportados.
- [ ] El Dev B revisó el modelo de tareas (lo usa en §10).

## A-03 · Metamodelo en JSON Schema

**Referencia:** `PROYECTO.md` §4.1 · `CONTRATOS.md` C1

Hacer:
- `modelado/metamodelo/agendakit-1.0.schema.json` (JSON Schema draft 2020-12) con todos los campos, tipos, enumeraciones, patrones y cardinalidades de C1.
- `additionalProperties: false` en todos los objetos.

Listo cuando:
- [ ] El ejemplo de `PROYECTO.md` §4.3 pasa la validación de esquema.
- [ ] Un modelo sin `servicios` o con `tipo: "pizzeria"` falla con un error de esquema.

## A-04 · Validador semántico (restricciones OCL)

**Referencia:** `PROYECTO.md` §4.2 · `CONTRATOS.md` C2

Hacer:
- `modelado/validacion/restricciones.js`: una función por invariante (`duracionValida`, `precioNoNegativo`, `rangoValido`, `idsServicioUnicos`, `idsEmpleadoUnicos`, `servicioConEmpleado`, `serviciosExisten`, `horarioDentroDelGeneral`, `intervaloValido`, `adelantoValido`).
- `modelado/validacion/validarModelo.js`: primero el esquema (con `ajv`), luego las restricciones solo si el esquema pasa. Devuelve el formato C2.
- Convertir los errores de `ajv` a mensajes en español con `regla: "schema"`.
- Script `npm run validar -- archivo.json` que imprime los errores.
- Pruebas (`node:test` o Vitest): un caso válido y al menos un caso inválido por restricción.

Listo cuando:
- [ ] Todas las pruebas pasan.
- [ ] `validarModelo` no usa nada exclusivo de Node (funciona en el navegador).
- [ ] Cada mensaje dice qué está mal y cómo corregirlo.

## A-05 · Modelos de ejemplo y seed

**Referencia:** `PROYECTO.md` §4.3

Hacer:
- `modelado/ejemplos/barberia.json` (el de `PROYECTO.md` §4.3).
- `modelado/ejemplos/consultorio.json`: un negocio bien distinto (por ejemplo, consultorio dental con `permitirElegirEmpleado: false`, servicios de 30 y 60 min e `intervaloMin: 30`).
- `backend/src/db/seed.js`: crea dos usuarios (`dueno@elfilo.mx` y `dueno@consultorio.mx`, contraseña `demo1234`, con bcrypt), sus negocios con los modelos y 5–10 citas de ejemplo en la semana actual.

Listo cuando:
- [ ] Ambos modelos pasan `npm run validar`.
- [ ] `npm run db:seed` se puede correr varias veces sin errores (limpia antes de insertar).
- [ ] Avisaste al Dev B que los ejemplos están listos (los usa desde el día 2).

## A-06 · Docs: DSL

**Referencia:** `PROYECTO.md` §4

Hacer `docs/04-dsl.md`:
- Sintaxis abstracta: diagrama del metamodelo + explicación de que el JSON Schema cumple el papel de Ecore.
- Restricciones en OCL y dónde se implementa cada una.
- Sintaxis concreta: los dos ejemplos y la mención de la segunda notación (los formularios del editor).
- Semántica por interpretación (tabla de §4.4).

Listo cuando:
- [ ] Cada invariante OCL apunta a su función en `restricciones.js`.

## A-07 · Cálculo de disponibilidad

**Referencia:** `PROYECTO.md` §11.4 · reglas RD-02, RD-04, RD-05

Hacer:
- `backend/src/servicios/disponibilidad.js`: función pura `calcularHorarios({ modelo, servicioId, empleadoId, fecha, citasActivas, ahora })` que devuelve el arreglo `horarios` de C5. Pura = recibe las citas y la hora actual como parámetros, para poder probarla.
- Manejar la zona horaria del negocio con `date-fns-tz` o `luxon`.
- Pruebas que cubran: horario propio del empleado vs. heredado, servicio que no cabe al final del bloque, choque con una cita existente, anticipación mínima, fecha fuera de `diasMaxAdelanto`, día sin horario, "cualquiera disponible".

Listo cuando:
- [ ] Pruebas pasando, incluido el caso PV-04 (Ana, sábado, de 09:00 a 13:30).
- [ ] Una cita cancelada no bloquea horario.

## A-08 · Endpoints públicos

**Referencia:** `CONTRATOS.md` C5

Hacer:
- `GET /api/n/:slug/modelo`
- `GET /api/n/:slug/disponibilidad`
- `POST /api/n/:slug/citas`: validar los datos del cliente (nombre 1–100, teléfono 10 dígitos, email válido u opcional), comprobar la disponibilidad, asignar empleado si viene `null` e insertar. Si PostgreSQL rechaza la inserción por la restricción `EXCLUDE` (código `23P01`), responder `409 HORARIO_OCUPADO`.
- Guardar `servicio_nombre` al insertar.

Listo cuando:
- [ ] Las respuestas coinciden exactamente con C5.
- [ ] PV-05: dos `POST` simultáneos al mismo horario producen un `201` y un `409` (probar con un script que lance ambos a la vez).
- [ ] Avisaste al Dev B para conectar el frontend (**hito H1**).

## A-09 · Login y middleware JWT

Hacer:
- `POST /api/auth/login` con bcrypt y `jsonwebtoken` (expira en 8 h).
- `middleware/auth.js`: verifica el token, carga `req.negocio` y responde `401 NO_AUTORIZADO` si falta o no es válido.

Listo cuando:
- [ ] Credenciales correctas → token. Incorrectas → `401 CREDENCIALES_INVALIDAS`.
- [ ] Las rutas `/api/panel/*` sin token → 401.

## A-10 · Endpoints del panel (citas)

**Referencia:** `CONTRATOS.md` C5 · `PROYECTO.md` §8.1

Hacer:
- `GET /api/panel/citas?desde&hasta` (solo las citas del negocio del token).
- `PATCH /api/panel/citas/:id` con la máquina de estados de §8.1 implementada como tabla de transiciones permitidas.

Listo cuando:
- [ ] Una transición no permitida (por ejemplo, `cancelada → confirmada`) responde `409 TRANSICION_INVALIDA`.
- [ ] Un dueño no puede ver ni modificar citas de otro negocio.

## A-11 · Endpoints del modelo (editor)

**Referencia:** `CONTRATOS.md` C5

Hacer:
- `GET /api/panel/modelo`.
- `PUT /api/panel/modelo`: correr `validarModelo` (el mismo del paquete `modelado`), comprobar `version` (bloqueo optimista) y guardar con `version + 1`.
- No permitir cambiar `negocio.id` (es el slug): si cambia, `422`.

Listo cuando:
- [ ] Modelo inválido → `422 MODELO_INVALIDO` con los errores C2 en `detalles`.
- [ ] `version` vieja → `409 VERSION_DESACTUALIZADA`.
- [ ] Después de un PUT válido, `GET /api/n/:slug/modelo` devuelve el modelo nuevo (PV-03).

## A-12 · Pruebas del backend y matriz de trazabilidad

**Referencia:** `PROYECTO.md` §9, §10.1

Hacer:
- Pruebas de integración de la API con Supertest contra una base de datos de prueba.
- Ejecutar y documentar los casos PV-01…PV-07 y PV-10 (los PV-08 y PV-09 son del Dev B).
- `docs/09-trazabilidad.md`: completar la matriz requisito → elemento del modelo → código → prueba, con la ruta real de cada archivo.

Listo cuando:
- [ ] `npm test` pasa en limpio.
- [ ] Cada RF y RNF aparece en la matriz.

## A-13 · Despliegue

Hacer:
- Desplegar backend + PostgreSQL (Render, Railway o similar) y el frontend (mismo servicio, Vercel o Netlify).
- Ajustar CORS y variables de entorno.
- Agregar al README las URLs públicas.

Listo cuando:
- [ ] La demo completa (`PROYECTO.md` §12) funciona en las URLs públicas.
