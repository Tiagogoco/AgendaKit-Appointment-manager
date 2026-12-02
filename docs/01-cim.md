# 01 · CIM — Modelo independiente de la computación

> Amplía `docs/PROYECTO.md` §0 a §1. Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

El CIM describe el problema **sin hablar todavía de software**: qué necesita el negocio, quién participa y qué se espera del sistema. Es el nivel más alto de la cadena MDD del proyecto:

```
CIM (este documento) → PIM → PSM → UI final
```

---

## 1. Alcance

La idea central: **cada negocio se describe con un modelo** (un documento JSON que sigue el DSL de AgendaKit). A partir de ese modelo, la aplicación construye en tiempo de ejecución la página pública de reservación, en versión Web (escritorio) y Móvil. Cambiar el modelo cambia la app; no se programa nada nuevo por negocio.

### 1.1 Dentro del alcance

| # | Módulo | Descripción | Requisitos |
|---|---|---|---|
| M1 | Página pública de reservación | El cliente elige servicio → empleado (opcional) → fecha y hora → captura sus datos → confirma. Sin cuenta. | RF-01 a RF-04, RF-11 |
| M2 | Panel del dueño | Ver citas del día o la semana, confirmar, cancelar y marcar como completada. | RF-06, RF-07 |
| M3 | Editor del modelo | Editar servicios, empleados, horarios y reglas; validar contra el metamodelo; vista previa Web y Móvil lado a lado; publicar. | RF-08, RF-09, RF-10 |
| M4 | Login | Solo para el dueño (correo y contraseña, JWT). | RF-05 |

### 1.2 Fuera del alcance

| Fuera del alcance | Consecuencia práctica |
|---|---|
| Notificaciones (correo, SMS, WhatsApp) | El cliente solo ve la confirmación en pantalla; el dueño revisa el panel. |
| Pagos o anticipos | La reserva no cobra nada. |
| Varias sucursales | **Un dueño = un negocio.** |
| Registro de clientes e historial | El cliente no tiene cuenta; sus datos viven solo en la cita. |
| Citas recurrentes, listas de espera, días festivos personalizados | Cada cita se reserva de forma individual. |
| App nativa | El **PSM Móvil es la misma app React** con componentes móviles, elegida por ancho de pantalla. |
| Más de una zona horaria | Todo opera en `America/Mexico_City`. |
| Generación de código M2T | Se documenta como trabajo futuro (ver `PROYECTO.md` §7). |

> **Regla del equipo:** cualquier funcionalidad que no esté en la tabla 1.1 se anota en "Trabajo futuro" de las conclusiones y no se implementa.

---

## 2. Problema

### 2.1 Situación actual

Los negocios pequeños de servicios (barberías, consultorios, estudios de uñas o tatuajes) gestionan sus citas por WhatsApp, llamadas o libreta. Esto provoca:

- Citas empalmadas o dobles reservaciones.
- Tiempo del dueño perdido contestando "¿tienes espacio mañana a las 5?".
- Clientes que no saben qué servicios hay, cuánto duran o cuánto cuestan.

### 2.2 Qué es común y qué cambia entre negocios

Cada negocio es distinto, pero **todos siguen el mismo proceso**. Esa combinación de proceso común y datos variables es lo que justifica un enfoque basado en modelos y una **factoría de software**: un solo sistema produce una página distinta para cada negocio.

![Proceso común y datos variables](diagramas/cim-proceso.svg)

*Fuente: [`diagramas/cim-proceso.mmd`](diagramas/cim-proceso.mmd)*

| Parte del proceso | Común a todos | Varía por negocio (vive en el modelo) |
|---|---|---|
| Elegir servicio | Siempre existe este paso | Qué servicios hay, su duración y su precio |
| Elegir quién atiende | Se ofrece solo si el negocio lo permite | Qué empleados hay, qué servicios ofrece cada uno y si el cliente puede elegir |
| Elegir horario | Siempre se ofrecen solo horarios realmente libres | Horario general, horario propio de cada empleado, anticipación mínima, días máximos de adelanto e intervalo |
| Apartar la cita | Siempre se capturan nombre, teléfono y correo opcional | Color primario y mensaje de bienvenida |

### 2.3 Por qué MDD

- **Variabilidad en datos, no en comportamiento:** lo que cambia entre negocios cabe en un modelo; el comportamiento es el mismo.
- **Un cambio en el modelo se refleja sin desplegar código** (RNF-04).
- **Dos plataformas desde un mismo modelo:** la interfaz Web y la Móvil se derivan del mismo PIM, por lo que el cliente completa las mismas tareas en ambas.

---

## 3. Actores

![Actores y módulos](diagramas/cim-contexto.svg)

*Fuente: [`diagramas/cim-contexto.mmd`](diagramas/cim-contexto.mmd)*

| Actor | Descripción | Objetivo principal | Módulos |
|---|---|---|---|
| Cliente | Persona que quiere una cita. No tiene cuenta. | Apartar un horario en pocos pasos desde su celular. | M1 |
| Dueño | Administra el negocio. Un dueño tiene un solo negocio. | Configurar su negocio y controlar las citas. | M2, M3, M4 |
| Sistema | AgendaKit. | Interpretar el modelo y evitar conflictos de horario. | M1, M3 |

---

## 4. Requisitos funcionales

| ID | Requisito | Actor | Módulo | Se comprueba con |
|---|---|---|---|---|
| RF-01 | Consultar los servicios del negocio con duración y precio. | Cliente | M1 | PV-01 |
| RF-02 | Elegir empleado, o "cualquiera disponible", si el negocio lo permite. | Cliente | M1 | PV-02, PV-03 |
| RF-03 | Ver solo los horarios realmente disponibles para el servicio y el empleado elegidos. | Cliente | M1 | PV-04, PV-06 |
| RF-04 | Registrar una cita con nombre, teléfono y correo (opcional). | Cliente | M1 | PV-05 |
| RF-05 | Iniciar sesión como dueño. | Dueño | M4 | — |
| RF-06 | Ver citas por día y por semana. | Dueño | M2 | — |
| RF-07 | Cambiar el estado de una cita (confirmar, cancelar, completar). | Dueño | M2 | — |
| RF-08 | Editar el modelo del negocio (servicios, empleados, horarios, reglas, presentación). | Dueño | M3 | PV-03, PV-08 |
| RF-09 | Validar el modelo contra el metamodelo y mostrar errores comprensibles. | Sistema | M3 | PV-07 |
| RF-10 | Mostrar la vista previa Web y Móvil del modelo antes de publicarlo. | Dueño | M3 | PV-08 |
| RF-11 | Impedir dos citas activas del mismo empleado que se empalmen. | Sistema | M1 | PV-05 |

Los casos PV-xx están definidos en `PROYECTO.md` §10.1. RF-05, RF-06 y RF-07 no tienen un caso PV propio; la tabla de consistencia de T2 (ver [`03-tareas.md`](03-tareas.md)) es la evidencia que `PROYECTO.md` §10.2 prevé para ellos.

### 4.1 Relación con las reglas del dominio

Los requisitos de "evitar conflictos" se apoyan en las reglas del dominio ([`02-dominio.md`](02-dominio.md)):

| Requisito | Reglas del dominio |
|---|---|
| RF-02 | RD-01 |
| RF-03 | RD-02, RD-04, RD-05 |
| RF-04 | RD-06 |
| RF-11 | RD-03 |

---

## 5. Requisitos no funcionales

| ID | Requisito | Cómo se evalúa (`PROYECTO.md` §10) |
|---|---|---|
| RNF-01 | La página de reservación se puede usar en un celular de 360 px de ancho. | PV-09 |
| RNF-02 | Reservar una cita toma 5 pasos o menos. | Tabla de consistencia (T1, Web vs. Móvil) |
| RNF-03 | Accesibilidad básica: etiquetas en todos los campos, navegación con teclado, contraste AA, el estado no se comunica solo con color. | Lighthouse ≥ 90 y recorrido solo con teclado |
| RNF-04 | Un cambio en el modelo se refleja en la página pública sin volver a desplegar código. | PV-03, PV-10 |
| RNF-05 | Los mensajes de error dicen qué pasó y cómo corregirlo. | PV-07 y revisión de los mensajes de `PROYECTO.md` §8.2 |

---

## 6. Supuestos y restricciones

Salen de los límites de `PROYECTO.md` §0 y de las decisiones del contrato C1:

- El cliente no tiene cuenta: se identifica solo por los datos que captura en la cita.
- Un dueño administra exactamente un negocio, y el negocio se identifica por un `slug` que aparece en la URL (`/n/:slug`).
- Una sola zona horaria: `America/Mexico_City`.
- La confirmación de una cita es manual: la hace el dueño desde el panel (`docs/08-interaccion.md` §8.1).
- Solo las citas `pendiente` y `confirmada` ocupan horario (`PROYECTO.md` §8.1).

---

## 7. Glosario

| Término | Significado en AgendaKit |
|---|---|
| Modelo (de negocio) | Documento JSON que describe un negocio y sigue el DSL. |
| Metamodelo | Definición de qué puede expresar un modelo (JSON Schema más restricciones). |
| DSL | Lenguaje específico del dominio con el que se escriben los modelos. |
| CIM, PIM, PSM | Niveles de abstracción: independiente de la computación, independiente de la plataforma y específico de la plataforma. |
| Factoría de software | Un mismo sistema que produce una aplicación distinta por cada modelo. |
| Intérprete | Pieza que lee el modelo y construye la interfaz en tiempo de ejecución, en lugar de generar código. |
| Slug | Identificador corto del negocio, usado en la URL (`barberia-el-filo`). |
| Cita activa | Cita en estado `pendiente` o `confirmada`. |

---

## 8. Dónde sigue cada cosa

| Elemento del CIM | Se refina en |
|---|---|
| Entidades y reglas del negocio | [`02-dominio.md`](02-dominio.md) |
| Lo que cada usuario necesita lograr | [`03-tareas.md`](03-tareas.md) |
| Qué puede expresar un modelo | `04-dsl.md` (A-06) |
| Interfaz abstracta y transformaciones | `05-pim.md`, `06-transformaciones.md` (Dev B) |
| Pruebas de los RF y RNF | `10-validacion.md` (Dev B) y `09-trazabilidad.md` (A-12) |
