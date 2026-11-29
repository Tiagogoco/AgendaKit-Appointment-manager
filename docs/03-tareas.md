# 03 · Modelo de tareas

> Amplía `docs/PROYECTO.md` §3. Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

El modelo de tareas describe **qué necesita lograr cada usuario**, sin decir con qué componentes. Es más estable que la interfaz: es la referencia con la que `PROYECTO.md` §10 comprueba que la versión Web y la Móvil permiten completar las mismas tareas.

> **Pendiente:** estos árboles están dibujados en Mermaid, no en CTTE (ConcurTaskTrees). CTTE es una herramienta de escritorio y todavía no se han dibujado ahí. Falta decidir si el profesor exige CTTE, Enterprise Architect o EMF (`PROYECTO.md` §14). Hasta entonces, los `.mmd` y los árboles de texto de este documento son la fuente.

---

## 1. Notación

Se usa la notación de `PROYECTO.md` §3, tomada de CTT:

| Símbolo | Operador | Significado |
|---|---|---|
| `>>` | Secuencia | La tarea de la derecha empieza cuando termina la de la izquierda. |
| `[]` | Elección | Se hace una de las tareas, no todas. |
| `[ ]` | Opcional | La tarea puede omitirse. |
| `*` | Iterativa | La tarea se repite las veces que haga falta. |

En los diagramas:

| Forma | Tipo de tarea |
|---|---|
| Rectángulo gris | Tarea abstracta (se descompone en subtareas) |
| Rectángulo redondeado azul | Interacción del usuario |
| Hexágono amarillo | Tarea del sistema |

Los operadores están en la arista que une cada subtarea con su hermana anterior. En un grupo de subtareas, la primera no lleva operador; cada una de las siguientes lleva el operador que la enlaza con la que está antes.

---

## 2. T1 — Reservar cita (Cliente)

**Requisitos que cubre:** RF-01, RF-02, RF-03, RF-04, RF-11.

![Árbol de tareas T1](diagramas/t1-reservar-cita.svg)

*Fuente: [`diagramas/t1-reservar-cita.mmd`](diagramas/t1-reservar-cita.mmd)*

```
Reservar cita
├── Elegir servicio            (consultar lista >> seleccionar)
├── >> [Elegir empleado]       (opcional, si permitirElegirEmpleado = true)
│       seleccionar empleado [] "cualquiera disponible"
├── >> Elegir fecha y hora
│       seleccionar fecha >> consultar horarios (sistema) >> seleccionar hora
├── >> Capturar datos          (nombre >> teléfono >> [correo])
├── >> Revisar resumen
└── >> Confirmar
        validar disponibilidad (sistema) >> registrar (sistema) >> mostrar confirmación
```

| Subtarea | Quién | Detalle | RF |
|---|---|---|---|
| Elegir servicio | Cliente | Consulta los servicios con duración y precio y elige uno. | RF-01 |
| Elegir empleado | Cliente | Opcional. Solo existe si `reglas.permitirElegirEmpleado` es `true`. Muestra los empleados que ofrecen el servicio, más "cualquiera disponible". | RF-02 |
| Elegir fecha y hora | Cliente y sistema | El cliente elige fecha; el sistema calcula los horarios libres; el cliente elige hora. | RF-03 |
| Capturar datos | Cliente | Nombre y teléfono obligatorios; correo opcional. | RF-04 |
| Revisar resumen | Cliente | Ve sus elecciones antes de confirmar. | — |
| Confirmar | Cliente y sistema | El sistema valida que el horario siga libre, registra la cita y muestra la confirmación. | RF-04, RF-11 |

**Si el horario se ocupó** mientras el cliente llenaba sus datos, la tarea regresa a "Elegir fecha y hora" conservando servicio, empleado y datos (comportamiento de `PROYECTO.md` §8.2).

---

## 3. T2 — Gestionar citas (Dueño)

**Requisitos que cubre:** RF-05, RF-06, RF-07.

![Árbol de tareas T2](diagramas/t2-gestionar-citas.svg)

*Fuente: [`diagramas/t2-gestionar-citas.mmd`](diagramas/t2-gestionar-citas.mmd)*

```
Gestionar citas
├── Iniciar sesión
├── >> Elegir vista (día [] semana)
└── >> * Atender cita
        seleccionar cita >> (confirmar [] cancelar [] completar)
```

| Subtarea | Quién | Detalle | RF |
|---|---|---|---|
| Iniciar sesión | Dueño | Correo y contraseña. | RF-05 |
| Elegir vista | Dueño | Día o semana. | RF-06 |
| Atender cita (iterativa) | Dueño | Selecciona una cita y elige una acción. Se repite por cada cita. | RF-07 |

Las acciones disponibles dependen del estado de la cita (`PROYECTO.md` §8.1): `pendiente` admite confirmar o cancelar; `confirmada` admite completar o cancelar; `completada` y `cancelada` no admiten ninguna.

---

## 4. T3 — Configurar negocio (Dueño)

**Requisitos que cubre:** RF-08, RF-09, RF-10.

![Árbol de tareas T3](diagramas/t3-configurar-negocio.svg)

*Fuente: [`diagramas/t3-configurar-negocio.mmd`](diagramas/t3-configurar-negocio.mmd)*

```
Configurar negocio
├── Abrir editor
├── >> * Editar elemento (servicios [] empleados [] horario [] reglas [] presentación)
├── >> Validar modelo (sistema)
├── >> Revisar vista previa (Web [] Móvil)
└── >> Publicar
```

| Subtarea | Quién | Detalle | RF |
|---|---|---|---|
| Abrir editor | Dueño | Entra al editor del modelo. | RF-08 |
| Editar elemento (iterativa) | Dueño | Cambia servicios, empleados, horario, reglas o presentación. Se repite. | RF-08 |
| Validar modelo | Sistema | Comprueba el modelo contra el metamodelo y las restricciones. | RF-09 |
| Revisar vista previa | Dueño | Ve la versión Web y la Móvil. | RF-10 |
| Publicar | Dueño | Solo es posible si el modelo es válido. | RF-08 |

---

## 5. Uso en la validación (`PROYECTO.md` §10)

La tabla de consistencia de §10.2 compara estos árboles en las dos plataformas. La plantilla se llena en la tarea B-12 (Dev B):

| Tarea | ¿Se completa en Web (1440 px)? | ¿Se completa en Móvil (360 px)? | Pasos en Web | Pasos en Móvil |
|---|---|---|---|---|
| T1 — Reservar cita | por llenar | por llenar | por llenar | por llenar |
| T2 — Gestionar citas | por llenar | por llenar | por llenar | por llenar |
| T3 — Configurar negocio | por llenar | por llenar | por llenar | por llenar |

El número de pasos de T1 también comprueba RNF-02 (5 pasos o menos).

---

## 6. Pendientes de este documento

- [ ] Redibujar T1, T2 y T3 en CTTE, o en la herramienta que pida el profesor, y guardar el archivo fuente en `docs/diagramas/` (`.cttx` u otro).
- [ ] Revisión del modelo de tareas por el Dev B, que lo usa en §10.
