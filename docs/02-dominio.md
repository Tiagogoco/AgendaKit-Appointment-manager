# 02 · Modelo de dominio

> Amplía `docs/PROYECTO.md` §2. Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

El modelo de dominio recoge las **entidades del negocio y sus reglas**, sin decir cómo se programan. Es el puente entre el CIM ([`01-cim.md`](01-cim.md)) y el metamodelo del DSL (`04-dsl.md`, A-06).

---

## 1. Diagrama de clases

![Diagrama de clases del dominio](diagramas/dominio-clases.svg)

*Fuente: [`diagramas/dominio-clases.mmd`](diagramas/dominio-clases.mmd) (Mermaid). Imagen exportada con `npx @mermaid-js/mermaid-cli`.*

---

## 2. Entidades

| Entidad | Qué representa | Atributos |
|---|---|---|
| `Negocio` | El negocio que usa AgendaKit. Es la raíz del modelo. | `id` (slug), `nombre`, `tipo`, `zonaHoraria`, `telefono` |
| `Servicio` | Algo que el negocio ofrece y que el cliente puede reservar. | `id` (slug), `nombre`, `duracionMin`, `precio` |
| `Empleado` | Persona que atiende los servicios. | `id` (slug), `nombre` |
| `BloqueHorario` | Un intervalo de atención en un día de la semana. | `dia`, `inicio`, `fin` |
| `ReglasReserva` | Condiciones con las que el negocio acepta reservas. | `anticipacionMinHoras`, `diasMaxAdelanto`, `intervaloMin`, `permitirElegirEmpleado` |
| `Cita` | Reserva de un servicio con un empleado en un horario. | `inicio`, `fin`, `estado`, `clienteNombre`, `clienteTelefono`, `clienteEmail` |

### 2.1 Valores permitidos

| Tipo | Valores |
|---|---|
| `TipoNegocio` | `barberia`, `consultorio`, `estetica`, `estudio`, `otro` |
| `Dia` | `lun`, `mar`, `mie`, `jue`, `vie`, `sab`, `dom` |
| `EstadoCita` | `pendiente`, `confirmada`, `completada`, `cancelada` (transiciones en `PROYECTO.md` §8.1) |

### 2.2 Restricciones de los atributos

Estas restricciones vienen del contrato C1 (`CONTRATOS.md`) y de la tabla `citas` (`PROYECTO.md` §11.2):

| Atributo | Restricción |
|---|---|
| `Negocio.id` | Slug: `^[a-z0-9-]{3,60}$`; aparece en la URL |
| `Servicio.id`, `Empleado.id` | Slug, único dentro de su negocio |
| `Negocio.nombre` | 1 a 80 caracteres |
| `Negocio.zonaHoraria` | `America/Mexico_City` |
| `Negocio.telefono` | 10 dígitos |
| `Servicio.duracionMin` | Mayor que 0 y múltiplo de 15 |
| `Servicio.precio` | Mayor o igual que 0 |
| `BloqueHorario` | `inicio < fin`, en formato `HH:MM` |
| `ReglasReserva.anticipacionMinHoras` | 0 a 72 |
| `ReglasReserva.diasMaxAdelanto` | 1 a 90 |
| `ReglasReserva.intervaloMin` | 15, 30 o 60 |
| `Cita.fin` | Siempre mayor que `inicio` |

---

## 3. Relaciones

| Relación | Multiplicidad | Significado |
|---|---|---|
| `Negocio` ◆— `Servicio` | 1 a 1..* | Un negocio ofrece al menos un servicio. Si el negocio desaparece, sus servicios también. |
| `Negocio` ◆— `Empleado` | 1 a 1..* | Un negocio tiene al menos un empleado. |
| `Negocio` ◆— `BloqueHorario` (horario general) | 1 a 1..* | El negocio tiene al menos un bloque de atención. |
| `Negocio` ◆— `ReglasReserva` | 1 a 1 | Cada negocio tiene un único conjunto de reglas. |
| `Empleado` ◆— `BloqueHorario` (horario propio) | 1 a 0..* | Un empleado puede tener horario propio. Con 0 bloques hereda el horario general. |
| `Empleado` — `Servicio` (ofrece) | * a 1..* | Cada empleado ofrece al menos un servicio. |
| `Cita` → `Servicio` | * a 1 | Toda cita es de un servicio. |
| `Cita` → `Empleado` | * a 1 | Toda cita es atendida por un empleado. |
| `Negocio` — `Cita` | 1 a 0..* | Un negocio acumula citas con el tiempo. |

---

## 4. Reglas del dominio

| ID | Regla | Entidades | Dónde se hace cumplir | Prueba |
|---|---|---|---|---|
| RD-01 | Una cita solo puede asignarse a un empleado que ofrezca el servicio. | `Cita`, `Empleado`, `Servicio` | Disponibilidad y creación de la cita (backend); `empleados[].servicios` en el modelo | PV-02 |
| RD-02 | Una cita debe caer completa dentro del horario del empleado (o del general si el empleado no tiene uno propio). | `Cita`, `Empleado`, `BloqueHorario` | `servicios/disponibilidad.js` | PV-04 |
| RD-03 | Un empleado no puede tener dos citas activas (pendiente o confirmada) que se empalmen. | `Cita`, `Empleado` | Restricción `EXCLUDE` en PostgreSQL; el backend traduce el rechazo a `409 HORARIO_OCUPADO` | PV-05 |
| RD-04 | No se pueden reservar citas en el pasado ni con menos de `anticipacionMinHoras`. | `Cita`, `ReglasReserva` | `servicios/disponibilidad.js` | PV-06 |
| RD-05 | No se pueden reservar citas a más de `diasMaxAdelanto` días. | `Cita`, `ReglasReserva` | `servicios/disponibilidad.js` | — |
| RD-06 | `fin = inicio + duracionMin` del servicio. | `Cita`, `Servicio` | El cliente envía solo `inicio` (contrato C5); el servidor calcula `fin` | PV-04 |

> Una cita cancelada o completada **no** ocupa horario: solo `pendiente` y `confirmada` cuentan para RD-03 (`PROYECTO.md` §8.1).

Los números de prueba (PV-xx) están en `PROYECTO.md` §10.1. RD-05 todavía no tiene un PV propio; la prueba unitaria de `calcularHorarios` (A-07) cubre "fecha fuera de `diasMaxAdelanto`".

---

## 5. Del dominio al modelo del DSL

El dominio describe el negocio; el metamodelo (`PROYECTO.md` §4.1) fija qué parte se escribe en el modelo JSON de cada negocio. No todo el dominio vive en el modelo:

| Elemento del dominio | En el modelo JSON | Dónde vive |
|---|---|---|
| `Negocio` | `negocio` | Modelo |
| `BloqueHorario` general | `horario[]` | Modelo |
| `Servicio` | `servicios[]` | Modelo |
| `Empleado` y su horario propio | `empleados[]` y `empleados[].horario` | Modelo |
| `ReglasReserva` | `reglas` | Modelo |
| `Cita` | — | Tabla relacional `citas` (datos operativos) |
| — (solo en el DSL) | `presentacion` (color primario y mensaje de bienvenida) | Modelo; no es una entidad del dominio, es configuración visual |

En la tabla `citas`, `servicio_id` y `empleado_id` son referencias por slug al modelo, y `servicio_nombre` guarda una copia del nombre: así la cita sigue siendo legible aunque el servicio se borre después del modelo (`PROYECTO.md` §11.2).
