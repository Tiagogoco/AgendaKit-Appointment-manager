# 03 · Modelo de tareas

> Amplía `docs/PROYECTO.md` §3. Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

El modelo de tareas describe **qué necesita lograr cada usuario**, sin decir con qué componentes. Es más estable que la interfaz: es la referencia con la que `PROYECTO.md` §10 comprueba que la versión Web y la Móvil permiten completar las mismas tareas.

> Los árboles están dibujados en **notación CTT** (ConcurTaskTrees): un ícono por categoría de tarea y los operadores temporales sobre la línea que une a las subtareas hermanas, como los presenta CTTE. Se generan con `docs/entrega/generar_diagramas.py` en lugar de con la herramienta de escritorio CTTE; el árbol de texto de cada sección es la misma información.

---

## 1. Notación

Se usan los operadores temporales de CTT:

| Símbolo | Operador | Significado |
|---|---|---|
| `>>` | Secuencia | La tarea de la derecha empieza cuando termina la de la izquierda. |
| `[]` | Elección | Se hace una de las tareas, no todas. |
| `[ ]` | Opcional | La tarea puede omitirse. |
| `*` | Iterativa | La tarea se repite las veces que haga falta. |

En los diagramas:

| Ícono | Categoría CTT |
|---|---|
| Nube gris | Tarea abstracta: se descompone en subtareas |
| Pantalla con una persona (azul) | Tarea de interacción: el usuario actúa sobre el sistema |
| Pantalla con un engrane (naranja) | Tarea de aplicación: la realiza el sistema |

Las subtareas hermanas cuelgan de una misma línea horizontal; el operador que las enlaza está escrito sobre esa línea, entre una y otra. Una tarea opcional va entre corchetes (`[Elegir empleado]`) y una iterativa lleva un asterisco (`Atender cita *`).

---

## 2. T1 — Reservar cita (Cliente)

**Requisitos que cubre:** RF-01, RF-02, RF-03, RF-04, RF-11.

![Árbol de tareas T1 en notación CTT](diagramas/t1-reservar-cita-ctt.svg)

*Fuente: `docs/entrega/generar_diagramas.py` (versión anterior en Mermaid: `diagramas/t1-reservar-cita.mmd`).*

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

![Árbol de tareas T2 en notación CTT](diagramas/t2-gestionar-citas-ctt.svg)

*Fuente: `docs/entrega/generar_diagramas.py` (versión anterior en Mermaid: `diagramas/t2-gestionar-citas.mmd`).*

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

![Árbol de tareas T3 en notación CTT](diagramas/t3-configurar-negocio-ctt.svg)

*Fuente: `docs/entrega/generar_diagramas.py` (versión anterior en Mermaid: `diagramas/t3-configurar-negocio.mmd`).*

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

## 5. Uso en la validación

La tabla de consistencia de `docs/10-validacion.md` §10.4 recorre estos árboles en las dos plataformas. Resumen del resultado:

| Tarea | ¿Se completa en Web (1440 px)? | ¿Se completa en Móvil (360 px)? | Pasos en Web | Pasos en Móvil |
|---|---|---|---|---|
| T1 — Reservar cita | Sí | Sí | 5 (4 sin el paso Empleado) | 5 (4 sin el paso Empleado) |
| T2 — Gestionar citas | Sí | Sí | Iniciar sesión → vista → 1 acción por cita | Iniciar sesión → vista → 1 acción por cita |
| T3 — Configurar negocio | Sí | Sí | Editar → Validar → Vista previa → Publicar | Editar → Validar → Vista previa → Publicar |

El número de pasos de T1 también comprueba RNF-02 (5 pasos o menos).

## 6. Limitaciones de este documento

- Los árboles no se dibujaron en la herramienta CTTE, sino con un generador propio que reproduce su notación. No hay archivo `.cttx` que abrir en CTTE.
- La revisión del modelo de tareas la hizo el mismo equipo que lo usa en la validación (`docs/10-validacion.md` §10.4); no hubo una revisión externa.
