# Anexo A. Arquitectura técnica

Este anexo describe cómo está construido AgendaKit: qué hace cada parte del repositorio, cómo se guardan los datos y qué expone la API. Es la base sobre la que corre la cadena del intérprete del capítulo 7.

## A.1 Vista general

![Arquitectura de AgendaKit](diagramas/arquitectura.svg)

*Fuente: `docs/entrega/generar_diagramas.py`*

El repositorio es un monorepo con *npm workspaces* y tres paquetes. `modelado/` no depende ni de React ni de Express: el frontend lo importa para interpretar el modelo y validarlo en el editor, y el backend lo importa para validar el modelo antes de publicarlo. Así, una misma función (`validarModelo`) decide qué es un modelo válido en el navegador y en el servidor.

El backend sigue capas: **rutas → middleware → controladores → servicios → modelos**. Las rutas solo declaran los endpoints; la lógica de negocio (disponibilidad, reservas, transiciones de estado, publicación del modelo) está en los servicios, y el acceso a PostgreSQL, en los modelos.

## A.2 Estructura de carpetas

```
agendakit/
├── docs/                       documentación, diagramas y evidencia de validación
├── modelado/                   compartido entre frontend y backend
│   ├── metamodelo/             agendakit-1.0.schema.json
│   ├── validacion/             validarModelo.js, restricciones.js
│   ├── transformaciones/       aPIM.js, aPIMPanel.js, aPSM.js
│   │   ├── reglas/             web.js, movil.js, comun.js (R1–R12)
│   │   └── pruebas/
│   └── ejemplos/               barberia.json, consultorio.json
├── backend/src/
│   ├── config/                 variables de entorno validadas
│   ├── rutas/                  auth, publico, panel, salud
│   ├── middleware/             auth (JWT), errores (C6), asincrono
│   ├── controladores/          auth, publico, panel, salud
│   ├── servicios/              disponibilidad, reservas, panelCitas, panelModelo,
│   │                           transiciones, autenticacion, tokens, validarCita
│   ├── modelos/                negocios, citas, usuarios
│   └── db/                     esquema.sql, pool.js, seed.js
└── frontend/src/
    ├── paginas/                Reservar, Login, Panel, Editor
    ├── reservacion/            FlujoReservacion (cadena aPIM → aPSM → Renderer)
    ├── render/                 Renderer.jsx y catálogos web/, movil/, comun/
    ├── editor/                 formularios, vista previa doble, rutas de error
    ├── panel/                  citas por día y por semana
    ├── hooks/                  usePlataforma (menos de 768 px = Móvil)
    ├── estilos/
    └── api/                    cliente.js, mock.js
```

## A.3 Base de datos

El modelo de cada negocio se guarda completo en una columna `JSONB`: es el artefacto central y el intérprete lo lee tal cual. Las citas son datos operativos y van en una tabla relacional (`backend/src/db/esquema.sql`):

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE negocios (
  id SERIAL PRIMARY KEY,
  usuario_id INT UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  slug VARCHAR(60) UNIQUE NOT NULL,
  modelo JSONB NOT NULL,
  version INT NOT NULL DEFAULT 1,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE citas (
  id SERIAL PRIMARY KEY,
  negocio_id INT NOT NULL REFERENCES negocios(id) ON DELETE CASCADE,
  servicio_id VARCHAR(60) NOT NULL,
  servicio_nombre VARCHAR(100) NOT NULL,
  empleado_id VARCHAR(60) NOT NULL,
  inicio TIMESTAMPTZ NOT NULL,
  fin TIMESTAMPTZ NOT NULL,
  cliente_nombre VARCHAR(100) NOT NULL,
  cliente_telefono VARCHAR(15) NOT NULL,
  cliente_email VARCHAR(120),
  estado VARCHAR(12) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'confirmada', 'completada', 'cancelada')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin > inicio),
  EXCLUDE USING gist (
    negocio_id WITH =,
    empleado_id WITH =,
    tstzrange(inicio, fin) WITH &&
  ) WHERE (estado IN ('pendiente', 'confirmada'))
);

CREATE INDEX idx_citas_negocio_inicio ON citas (negocio_id, inicio);
```

La restricción `EXCLUDE` implementa RD-03 en la base de datos: aunque dos clientes confirmen al mismo tiempo, solo una cita entra, y el backend traduce el rechazo a `409 HORARIO_OCUPADO`. `servicio_nombre` guarda una copia por si después el servicio se borra del modelo. `version` permite detectar que otro editor publicó antes (`409` en el editor, §8.3).

## A.4 API

Todas las respuestas siguen el contrato C5 y los errores, el formato C6 (Anexo C).

| Método | Ruta | Autenticación | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | — | Devuelve un JWT con expiración |
| GET | `/api/n/:slug/modelo` | — | Modelo publicado del negocio |
| GET | `/api/n/:slug/disponibilidad?servicio=&empleado=&fecha=` | — | Horarios libres |
| POST | `/api/n/:slug/citas` | — | Registra una cita (`409` si el horario se ocupó, `422` si un dato es inválido) |
| GET | `/api/panel/citas?desde=&hasta=` | JWT | Citas del negocio |
| PATCH | `/api/panel/citas/:id` | JWT | Cambia el estado (`409 TRANSICION_INVALIDA` si no está permitido) |
| GET | `/api/panel/modelo` | JWT | Modelo actual, para el editor |
| PUT | `/api/panel/modelo` | JWT | Valida y publica (`422` con los errores si es inválido) |
| GET | `/api/salud` | — | Estado del servidor |

## A.5 Cálculo de disponibilidad

`calcularHorarios` (`backend/src/servicios/disponibilidad.js`):

1. Toma a los empleados que ofrecen el servicio, o solo al elegido.
2. Para cada uno, toma su horario de ese día; si no declara horario propio, usa el general.
3. Genera inicios cada `intervaloMin` donde `inicio + duracionMin` cabe en el bloque.
4. Quita los que empiezan antes de `ahora + anticipacionMinHoras` y rechaza fechas más allá de `diasMaxAdelanto`.
5. Quita los que se empalman con citas activas (pendientes o confirmadas) del empleado.
6. Con "cualquiera disponible", une los inicios de todos los candidatos y recuerda qué empleados tienen libre cada uno; al reservar, la cita se asigna al primero libre.
