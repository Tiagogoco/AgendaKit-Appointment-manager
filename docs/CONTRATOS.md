# Contratos entre Dev A y Dev B

Este archivo fija los formatos que un desarrollador produce y el otro consume. Gracias a él pueden trabajar en paralelo desde el día 1.

**Regla:** cualquier cambio a este archivo sigue el proceso de "Cambios a los contratos" de `CONTRIBUTING.md`.

| # | Contrato | Lo produce | Lo consume |
|---|---|---|---|
| C1 | Modelo de negocio (DSL) | Dev A (metamodelo, ejemplos, editor guarda) | Dev B (`aPIM`, editor) |
| C2 | Resultado de validación | Dev A (`validarModelo`) | Dev B (editor), Dev A (API) |
| C3 | Nodo PIM | Dev B (`aPIM`) | Dev B (`aPSM`) |
| C4 | Nodo PSM | Dev B (`aPSM`) | Dev B (`Renderer`) |
| C5 | API REST | Dev A | Dev B |
| C6 | Formato de error de la API | Dev A | Dev B |

---

## C1 — Modelo de negocio

Definición completa: `docs/PROYECTO.md` §4. Ejemplo canónico: `modelado/ejemplos/barberia.json`.

Resumen de campos:

| Campo | Tipo | Reglas |
|---|---|---|
| `metamodelo` | string | Siempre `"agendakit/1.0"` |
| `negocio.id` | slug | `^[a-z0-9-]{3,60}$`, se usa en la URL |
| `negocio.nombre` | string | 1–80 caracteres |
| `negocio.tipo` | enum | `barberia`, `consultorio`, `estetica`, `estudio`, `otro` |
| `negocio.zonaHoraria` | string | `"America/Mexico_City"` |
| `negocio.telefono` | string | 10 dígitos |
| `horario[]` | BloqueHorario | Al menos 1 |
| `servicios[]` | Servicio | Al menos 1 |
| `servicios[].duracionMin` | int | > 0, múltiplo de 15 |
| `servicios[].precio` | number | ≥ 0 |
| `servicios[].descripcion` | string | Opcional |
| `empleados[]` | Empleado | Al menos 1 |
| `empleados[].servicios` | slug[] | Al menos 1, deben existir |
| `empleados[].horario` | BloqueHorario[] | Puede estar vacío: hereda el horario general |
| `reglas.anticipacionMinHoras` | int | 0–72 |
| `reglas.diasMaxAdelanto` | int | 1–90 |
| `reglas.intervaloMin` | int | 15, 30 o 60 |
| `reglas.permitirElegirEmpleado` | bool | |
| `presentacion.colorPrimario` | string | `^#[0-9A-Fa-f]{6}$` |
| `presentacion.mensajeBienvenida` | string | Opcional, ≤ 140 caracteres |

`BloqueHorario`: `{ "dia": "lun|mar|mie|jue|vie|sab|dom", "inicio": "HH:MM", "fin": "HH:MM" }`, con `inicio < fin`.

---

## C2 — Resultado de validación

Firma (en `modelado/validacion/validarModelo.js`):

```js
validarModelo(modelo) // → { valido: boolean, errores: ErrorModelo[] }
```

```json
{
  "valido": false,
  "errores": [
    {
      "ruta": "servicios[0].duracionMin",
      "regla": "duracionValida",
      "mensaje": "La duración de \"Corte clásico\" debe ser múltiplo de 15 minutos (por ejemplo 15, 30 o 45)."
    }
  ]
}
```

- `ruta`: notación con puntos y corchetes, apunta al campo con el problema.
- `regla`: nombre del invariante OCL de `PROYECTO.md` §4.2, o `schema` si el error viene del JSON Schema.
- `mensaje`: en español, dice qué está mal y cómo corregirlo.
- La función es **pura**: no lee base de datos ni red. Funciona igual en Node y en el navegador.
- Si el modelo ni siquiera es un objeto, el error lleva `ruta: "(modelo)"` y el editor lo muestra como error general, sin campo asociado.

---

## C3 — Nodo PIM

Firma (en `modelado/transformaciones/aPIM.js`):

```js
aPIM(modelo, contexto, opciones?) // → NodoPIM (raíz: Flujo "Reservar")
```

`contexto` = `{ servicioId?, empleadoId?, fecha?, inicio?, cliente? }`, las elecciones actuales del usuario, para generar las opciones dependientes.

- `empleadoId: null` significa "cualquiera disponible" (igual que en C5).
- `inicio` es el horario elegido, en el formato de C5 (`2026-12-05T10:30:00-06:00`). `cliente` es `{ nombre?, telefono?, email? }`, lo capturado hasta el momento. Los dos se usan para el `Resumen` (hora y datos del cliente) y para calcular `Paso.completo` en "Horario" y "Tus datos".

`opciones` = `{ ahora? }`: el instante de referencia para calcular `min` y `max` de `SeleccionFecha`. Por omisión es la hora actual; las pruebas lo fijan para que el resultado no dependa del día.

Forma general:

```json
{
  "tipo": "SeleccionUnica",
  "id": "paso-servicio",
  "etiqueta": "¿Qué servicio quieres?",
  "props": {},
  "hijos": []
}
```

| `tipo` | `props` |
|---|---|
| `Flujo` | `{ titulo }` |
| `Paso` | `{ titulo, completo: bool }` |
| `SeleccionUnica` | `{ campo, obligatorio, opciones: [{ valor, titulo, detalle? }] }` |
| `SeleccionFecha` | `{ campo, min: "YYYY-MM-DD", max: "YYYY-MM-DD", diasHabiles: ["mar", …] }` |
| `SeleccionHorario` | `{ campo, origen: "api-disponibilidad" }` |
| `Formulario` | `{ }` (los campos van en `hijos`) |
| `Campo` | `{ campo, tipoDato: "texto" \| "telefono" \| "email", obligatorio, max? }` |
| `Resumen` | `{ items: [{ etiqueta, valor }] }` |
| `Accion` | `{ accion, prioridad: "primaria" \| "secundaria" }` |
| `Mensaje` | `{ nivel: "exito" \| "error" \| "aviso", texto }` |
| `ListaDatos` | `{ columnas: [{ campo, etiqueta }], acciones: [accion] }` |
| `Navegacion` | `{ items: [{ etiqueta, ruta }] }` |
| `Confirmacion` | `{ texto, accionConfirmar, accionCancelar }` |

---

## C4 — Nodo PSM

Firma (en `modelado/transformaciones/aPSM.js`):

```js
aPSM(nodoPIM, plataforma) // plataforma: "web" | "movil" → NodoPSM
```

```json
{
  "componente": "ListaVertical",
  "id": "paso-servicio",
  "props": { "etiqueta": "¿Qué servicio quieres?", "opciones": [] },
  "hijos": []
}
```

- `componente` debe existir en el catálogo del `Renderer` para esa plataforma (`frontend/src/render/web/` o `movil/`).
- Si un `tipo` PIM no tiene regla, `aPSM` lanza un error con el texto `Sin regla <plataforma> para <tipo>`.
- La tabla de reglas R1–R12 está en `PROYECTO.md` §6.1.

---

## C5 — API REST

Base: `/api`. Formato JSON. Fechas y horas en ISO 8601 con zona: `2026-12-05T10:30:00-06:00`.
Auth: `Authorization: Bearer <jwt>` en las rutas `/panel`.

### POST `/api/auth/login`

```json
{ "email": "dueno@elfilo.mx", "password": "demo1234" }
```
`200`
```json
{ "token": "eyJ...", "negocio": { "slug": "barberia-el-filo", "nombre": "Barbería El Filo" } }
```
`401` → `CREDENCIALES_INVALIDAS`

### GET `/api/n/:slug/modelo`

`200` → el modelo de negocio (C1).
`404` → `NEGOCIO_NO_ENCONTRADO`

### GET `/api/n/:slug/disponibilidad?servicio=corte&empleado=luis&fecha=2026-12-05`

`empleado` es opcional; si falta, se calcula para "cualquiera disponible".

`200`
```json
{
  "fecha": "2026-12-05",
  "servicio": "corte",
  "horarios": [
    { "inicio": "2026-12-05T10:00:00-06:00", "empleados": ["luis", "ana"] },
    { "inicio": "2026-12-05T10:15:00-06:00", "empleados": ["luis"] }
  ]
}
```
`422` → `PARAMETROS_INVALIDOS` (servicio inexistente, fecha fuera de rango, etc.)

### POST `/api/n/:slug/citas`

```json
{
  "servicioId": "corte",
  "empleadoId": null,
  "inicio": "2026-12-05T10:00:00-06:00",
  "cliente": { "nombre": "Mario López", "telefono": "2221112233", "email": null }
}
```
`empleadoId: null` = "cualquiera disponible"; el servidor asigna el primero libre.

`201`
```json
{
  "id": 42,
  "estado": "pendiente",
  "inicio": "2026-12-05T10:00:00-06:00",
  "fin": "2026-12-05T10:30:00-06:00",
  "servicio": { "id": "corte", "nombre": "Corte clásico" },
  "empleado": { "id": "luis", "nombre": "Luis" }
}
```
`409` → `HORARIO_OCUPADO` · `422` → `DATOS_INVALIDOS`

### GET `/api/panel/citas?desde=2026-12-01&hasta=2026-12-07`

`200`
```json
{
  "citas": [
    {
      "id": 42,
      "estado": "pendiente",
      "inicio": "2026-12-05T10:00:00-06:00",
      "fin": "2026-12-05T10:30:00-06:00",
      "servicio": { "id": "corte", "nombre": "Corte clásico" },
      "empleado": { "id": "luis", "nombre": "Luis" },
      "cliente": { "nombre": "Mario López", "telefono": "2221112233", "email": null }
    }
  ]
}
```

### PATCH `/api/panel/citas/:id`

```json
{ "estado": "confirmada" }
```
Transiciones válidas (`PROYECTO.md` §8.1): `pendiente → confirmada | cancelada`, `confirmada → completada | cancelada`.
`200` → la cita actualizada · `409` → `TRANSICION_INVALIDA` · `404` → `CITA_NO_ENCONTRADA`

### GET `/api/panel/modelo`

`200` → `{ "modelo": { … }, "version": 3, "actualizadoEn": "…" }`

### PUT `/api/panel/modelo`

```json
{ "modelo": { … }, "version": 3 }
```
`200` → `{ "version": 4 }`
`422` → `MODELO_INVALIDO`, con `detalles` = arreglo de errores C2
`409` → `VERSION_DESACTUALIZADA` (alguien publicó antes)

---

## C6 — Formato de error de la API

Todas las respuestas 4xx y 5xx:

```json
{
  "error": {
    "codigo": "HORARIO_OCUPADO",
    "mensaje": "Ese horario acaba de ocuparse. Elige otro; tus datos se guardaron.",
    "detalles": null
  }
}
```

- `codigo`: constante en MAYÚSCULAS. El frontend decide qué hacer según el código, no según el mensaje.
- `mensaje`: en español y listo para mostrarse al usuario.
- `detalles`: opcional (por ejemplo, la lista de errores C2 en `MODELO_INVALIDO`, o errores por campo en `DATOS_INVALIDOS`: `[{ "campo": "cliente.telefono", "mensaje": "…" }]`).

Códigos: `CREDENCIALES_INVALIDAS`, `NO_AUTORIZADO`, `NO_ENCONTRADO` (ruta de la API que no existe), `NEGOCIO_NO_ENCONTRADO`, `CITA_NO_ENCONTRADA`, `PARAMETROS_INVALIDOS`, `DATOS_INVALIDOS`, `HORARIO_OCUPADO`, `TRANSICION_INVALIDA`, `MODELO_INVALIDO`, `VERSION_DESACTUALIZADA`, `ERROR_INTERNO`.
