# AgendaKit

Generador de páginas de citas para negocios pequeños (barberías, consultorios, estudios), construido con **desarrollo basado en modelos (MDD)**.

Cada negocio se describe con un **modelo JSON** que sigue nuestro DSL. La aplicación valida ese modelo contra un **metamodelo**, lo transforma en una interfaz abstracta (**PIM**) y luego en una interfaz concreta para **Web** o **Móvil** (**PSM**), y la renderiza en tiempo de ejecución. Cambiar el modelo cambia la app sin tocar código.

> Proyecto final · Desarrollo Basado en Modelos (ITIS 600) · BUAP

---

## Documentos del repositorio

Léanlos en este orden:

| Documento | Para qué sirve |
|---|---|
| [`docs/PROYECTO.md`](docs/PROYECTO.md) | **Fuente de verdad.** Alcance, requisitos, modelos, metamodelo, reglas de transformación, estados, base de datos y plan. |
| [`docs/CONTRATOS.md`](docs/CONTRATOS.md) | Formatos compartidos entre los dos desarrolladores: modelo, PIM, PSM, API y errores. **No se cambian sin acuerdo.** |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Ramas, commits, pull requests y reglas de trabajo. |
| [`docs/tareas/DEV-A.md`](docs/tareas/DEV-A.md) | Tareas del Dev A: **modelado + backend**. |
| [`docs/tareas/DEV-B.md`](docs/tareas/DEV-B.md) | Tareas del Dev B: **transformaciones + frontend**. |

---

## Reparto del trabajo

| | Dev A — Modelado y backend | Dev B — Transformaciones y frontend |
|---|---|---|
| Código | `modelado/metamodelo`, `modelado/validacion`, `modelado/ejemplos`, `backend/` | `modelado/transformaciones`, `frontend/` |
| Documentación | §1 CIM, §2 Dominio, §3 Tareas, §4 DSL, §9 Trazabilidad | §5 PIM, §6 Transformaciones, §7 Intérprete, §8 Estados, §10 Validación |
| Entrega clave | El modelo se valida, se guarda y la API responde | El modelo se ve como página Web y Móvil |

Ambos trabajan en paralelo porque los formatos están fijados en `docs/CONTRATOS.md`. Mientras la API no exista, el Dev B usa los modelos de `modelado/ejemplos/` y respuestas simuladas.

### Hitos

| Hito | Día | Criterio |
|---|---|---|
| **H0** | 1 | Repo listo, contratos revisados por ambos, `npm run dev` levanta front y back. |
| **H1** | 5 | Se reserva una cita de punta a punta en Web y en Móvil contra la API real. |
| **H2** | 8 | Panel del dueño con login y editor con vista previa doble funcionando. |
| **H3** | 10 | Pruebas PV-01…PV-10 ejecutadas, documentación completa, demo ensayada. |

---

## Arquitectura

```
modelo.json ──validar──▶ ModeloNegocio válido
     ──aPIM (M2M)──▶ PIM_UI
     ──aPSM (M2M)──▶ PSM_Web | PSM_Movil
     ──Renderer──▶ componentes React
```

Monorepo con npm workspaces:

```
agendakit/
├── docs/                 documentación MDE (secciones 01–10) y tareas
├── modelado/             paquete compartido por front y back
│   ├── metamodelo/       JSON Schema del DSL                    (Dev A)
│   ├── validacion/       validador + restricciones OCL          (Dev A)
│   ├── ejemplos/         barberia.json, consultorio.json        (Dev A)
│   └── transformaciones/ aPIM, aPSM, reglas web y móvil         (Dev B)
├── backend/              Express + PostgreSQL                   (Dev A)
└── frontend/             React + Vite                           (Dev B)
```

---

## Requisitos

- Node.js 20 o superior
- PostgreSQL 15 o superior
- npm 10 o superior

## Instalación

```bash
git clone https://github.com/Tiagogoco/AgendaKit-Appointment-manager.git
cd AgendaKit-Appointment-manager
npm install
cp backend/.env.example backend/.env
```

Configurar `backend/.env`:

```
PORT=3001
DATABASE_URL=postgres://usuario:password@localhost:5432/agendakit
JWT_SECRET=cambia-esto
```

Crear la base de datos y cargar los ejemplos:

```bash
createdb agendakit
npm run db:init
npm run db:seed
```

Levantar todo:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001
- Página de ejemplo: http://localhost:5173/n/barberia-el-filo
- Panel: http://localhost:5173/panel (usuario de prueba en el seed: `dueno@elfilo.mx` / `demo1234`)

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Levanta backend y frontend juntos |
| `npm run db:init` | Ejecuta `backend/src/db/esquema.sql` |
| `npm run db:seed` | Crea usuarios de prueba y carga los modelos de `modelado/ejemplos/` |
| `npm test` | Pruebas de `modelado` y `backend` (las de integración usan PostgreSQL, ver abajo) |
| `npm run validar -- <archivo.json>` | Valida un modelo contra el metamodelo desde la terminal |

Las pruebas de integración del backend necesitan PostgreSQL en marcha y usan una base **aparte** (por defecto `agendakit_test`, que se crea sola). Para usar otra, define `TEST_DATABASE_URL` en `backend/.env`. Esa base se borra y recrea en cada corrida, por eso solo se aceptan bases cuyo nombre contenga `test`. Los resultados y la matriz de trazabilidad están en [`docs/09-trazabilidad.md`](docs/09-trazabilidad.md).

> Los scripts se crean en las tareas A-01 y B-01. Si algo de esta sección todavía no existe, revisen el estado de esas tareas.

---

## Despliegue

AgendaKit se despliega como **un solo servicio**: el backend de Node sirve la API (`/api`) y, en producción, también el frontend compilado (`frontend/dist`), con una base PostgreSQL gestionada. Así todo vive en el mismo origen: no hace falta CORS y el cliente del frontend, que llama a `/api`, funciona sin cambios.

| Paso | Comando o valor |
|---|---|
| Comando de compilación | `npm ci && npm run build` |
| Comando de inicio | `npm start` |
| Una sola vez, con la base ya creada | `npm run db:init` y, para la demo, `npm run db:seed` |

Variables de entorno del servicio:

| Variable | Obligatoria | Qué es |
|---|---|---|
| `NODE_ENV` | Sí | `production`. Activa la validación de la configuración y sirve el frontend compilado. |
| `DATABASE_URL` | Sí | Dirección de PostgreSQL. Si el proveedor exige SSL, usa la dirección con los parámetros que indique. |
| `JWT_SECRET` | Sí | Mínimo 32 caracteres y distinto del valor de ejemplo. Si es débil, **el servidor se niega a arrancar**. Genéralo con `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. |
| `PORT` | No | Casi siempre lo define el proveedor. Por defecto 3001. |
| `CORS_ORIGINS` | No | Solo si el frontend va en **otro** dominio: orígenes permitidos separados por comas (`https://app.example.com`, sin barra final). Si no se define, en producción no se permite ningún origen cruzado. |
| `FRONTEND_DIST` | No | Carpeta del frontend compilado, si no está en `frontend/dist`. |

Notas:

- El esquema usa la extensión `btree_gist` (`CREATE EXTENSION`). Comprueba que tu proveedor de PostgreSQL permita crearla.
- Si el frontend se sirviera desde otro dominio (por ejemplo Vercel o Netlify), el cliente de `frontend/` tendría que llamar a la URL del backend en lugar de `/api` y habría que definir `CORS_ORIGINS`. Eso requiere un cambio en `frontend/`, que es del Dev B.
- Cada vez que se cambia el modelo desde el editor, la página pública lo refleja sin volver a desplegar.

**URLs públicas:** _por completar cuando se despliegue (tarea A-13)._

---

## Alcance

**Incluye:** página pública de reservación, panel del dueño, editor del modelo con vista previa Web/Móvil, login del dueño.

**No incluye:** notificaciones, pagos, sucursales, cuentas de cliente, citas recurrentes, app nativa, generación de código M2T.

Cualquier idea fuera del alcance va a la sección "Trabajo futuro" de `docs/PROYECTO.md`, no al código.
