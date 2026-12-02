# 5. PIM de interfaz de usuario

> Amplía `PROYECTO.md` §5. Contrato del nodo PIM: `CONTRATOS.md` C3. Implementación: [`modelado/transformaciones/aPIM.js`](../modelado/transformaciones/aPIM.js).

El PIM (*Platform Independent Model*) de la interfaz dice **qué** tiene que hacer la pantalla sin decir **con qué** componentes. No sabe si se va a ver en un celular o en un escritorio: eso lo decide la transformación a PSM (§6).

## 5.1 Niveles del marco Camaleón

AgendaKit sigue los cuatro niveles del marco Camaleón (*Cameleon Reference Framework*). Cada nivel se obtiene del anterior con una transformación:

![Niveles del marco Camaleón en AgendaKit](diagramas/camaleon-niveles.svg)

*Fuente: `diagramas/camaleon-niveles.mmd`*

| Nivel Camaleón | En AgendaKit | Artefacto | Cómo se obtiene |
|---|---|---|---|
| Tareas y conceptos | Modelo de tareas T1–T3 (`docs/03-tareas.md`) y modelo de negocio (`docs/04-dsl.md`) | `modelo.json` (C1) | Lo escribe el dueño en el editor |
| UI abstracta (**PIM**) | Árbol de interactores abstractos | Nodo PIM (C3) | `aPIM(modelo, contexto)` |
| UI concreta (**PSM**) | Árbol de componentes Web o Móvil | Nodo PSM (C4) | `aPSM(pim, plataforma)` |
| UI final | Componentes React en el navegador | DOM | `Renderer` |

La tarea T1 "Reservar cita" es la que más pesa en el PIM: su estructura (`servicio >> [empleado] >> fecha y hora >> datos >> revisar y confirmar`) es la secuencia de `Paso` del `Flujo`.

## 5.2 Vocabulario de interactores

Los interactores son el vocabulario del PIM. Cada nodo tiene la forma de C3: `{ tipo, id, etiqueta, props, hijos }`.

| Interactor | Intención | `props` (C3) | ¿Lo usa el flujo de reservación? |
|---|---|---|---|
| `Flujo` | Secuencia de pasos con avance y retroceso | `titulo` | Sí: la raíz |
| `Paso` | Una etapa del flujo con un objetivo | `titulo`, `completo` | Sí: 4 o 5 |
| `SeleccionUnica` | Elegir una opción de un conjunto | `campo`, `obligatorio`, `opciones[{valor, titulo, detalle?}]` | Sí: servicio y empleado |
| `SeleccionFecha` | Elegir un día dentro de un rango permitido | `campo`, `min`, `max`, `diasHabiles` | Sí |
| `SeleccionHorario` | Elegir una hora de una lista calculada | `campo`, `origen: "api-disponibilidad"` | Sí |
| `Formulario` / `Campo` | Capturar datos, con tipo y obligatoriedad | `Campo`: `campo`, `tipoDato`, `obligatorio`, `max?` | Sí: nombre, teléfono, correo |
| `Resumen` | Mostrar las elecciones actuales | `items[{etiqueta, valor}]` | Sí |
| `Accion` | Ejecutar una orden | `accion`, `prioridad` | Sí: "Confirmar cita" |
| `Mensaje` | Informar éxito, error o aviso | `nivel`, `texto` | Sí: éxito |
| `ListaDatos` | Colección de registros con acciones | `columnas`, `acciones` | No (panel, B-09) |
| `Navegacion` | Moverse entre secciones | `items[{etiqueta, ruta}]` | No (panel, B-08) |
| `Confirmacion` | Confirmar una acción destructiva | `texto`, `accionConfirmar`, `accionCancelar` | No (panel, B-09) |

## 5.3 La transformación T_PIM: `aPIM(modelo, contexto)`

`aPIM` es una **función pura**: recibe el modelo de negocio validado y las elecciones actuales del usuario, y devuelve el árbol PIM. No usa React, `fetch` ni nada exclusivo de Node, así que se ejecuta igual en el navegador y en las pruebas con `node:test`.

```js
aPIM(modelo, contexto, { ahora } = {}) // → Flujo "Reservar"
// contexto = { servicioId?, empleadoId?, fecha?, inicio?, cliente? }   (empleadoId: null = "cualquiera disponible")
// cliente  = { nombre?, telefono?, email? }   (lo capturado hasta el momento; puede venir incompleto)
```

El tercer parámetro opcional fija el instante de referencia (por omisión, la hora actual), para que las pruebas que calculan fechas den siempre el mismo resultado.

### Reglas de T_PIM (qué elemento del modelo produce qué interactor)

| Elemento del modelo (C1) | Interactor que produce | Regla |
|---|---|---|
| `servicios[]` | `Paso "Servicio"` → `SeleccionUnica` | Una opción por servicio, con `detalle` = `"30 min · $150"` |
| `reglas.permitirElegirEmpleado` | `Paso "Empleado"` | **El paso solo existe si es `true`** (PV-03) |
| `empleados[].servicios` + `contexto.servicioId` | Opciones de `SeleccionUnica` de empleado | Solo los empleados que ofrecen el servicio elegido, más "Cualquiera disponible" (`valor: null`) (PV-02) |
| `reglas.anticipacionMinHoras` | `SeleccionFecha.min` | Día de `ahora + anticipacionMinHoras` en la zona del negocio (RD-04) |
| `reglas.diasMaxAdelanto` | `SeleccionFecha.max` | Hoy + `diasMaxAdelanto` (RD-05) |
| `horario` / `empleados[].horario` | `SeleccionFecha.diasHabiles` | Días del horario del empleado elegido, o del general si no tiene uno propio (RD-02). Con "cualquiera", la unión de los empleados que ofrecen el servicio |
| — (fijo) | `SeleccionHorario` | `origen: "api-disponibilidad"`: las horas las calcula el backend (A-07) |
| — (fijo) | `Formulario` con 3 `Campo` | `cliente.nombre` (texto, obligatorio, 100), `cliente.telefono` (teléfono, obligatorio, 10), `cliente.email` (email, opcional, 120) |
| `contexto` | `Resumen.items` | Lo que ya se eligió, en orden: servicio, empleado, fecha, **hora** (de `inicio`) y los datos del cliente que se hayan capturado (**nombre**, **teléfono**, **correo**) |
| `contexto` | `Paso.completo` | Servicio: hay un servicio válido. Empleado: hay un empleado que lo ofrece o "cualquiera". Horario: hay un `inicio` **en la fecha elegida**. Tus datos: hay nombre y teléfono (el correo es opcional). Confirmar: siempre `false` (ver §5.6) |

### PIM del flujo de reservación

El diagrama muestra el árbol de interactores que produce `aPIM` y de qué parte del modelo sale cada uno. El paso Empleado tiene borde punteado porque solo existe si `reglas.permitirElegirEmpleado` es `true`.

![PIM del flujo de reservación](diagramas/pim-reservacion.svg)

*Fuente: `diagramas/pim-reservacion.mmd`*

### PIM real que genera `aPIM`

Barbería El Filo (`PROYECTO.md` §4.3) con `contexto = { servicioId: "completo" }`, generado el 1 de diciembre de 2026 al mediodía:

```
Flujo "Reservar" (flujo-reservar)
  Paso "Servicio" (paso-servicio)
    SeleccionUnica "¿Qué servicio quieres?" (seleccion-servicio)
  Paso "Empleado" (paso-empleado)
    SeleccionUnica "¿Quién te atiende?" (seleccion-empleado)
  Paso "Horario" (paso-horario)
    SeleccionFecha "¿Qué día?" (seleccion-fecha)
    SeleccionHorario "¿A qué hora?" (seleccion-horario)
  Paso "Tus datos" (paso-datos)
    Formulario "Tus datos" (formulario-datos)
      Campo "Nombre" (campo-nombre)
      Campo "Teléfono" (campo-telefono)
      Campo "Correo electrónico" (campo-email)
  Paso "Confirmar" (paso-confirmar)
    Resumen "Resumen de tu cita" (resumen)
    Accion "Confirmar cita" (accion-confirmar)
  Mensaje "Cita registrada" (mensaje-exito)
```

Dos nodos completos del mismo árbol. Con "Corte + barba" elegido, el paso Empleado solo ofrece a Luis, porque Ana no ofrece ese servicio (PV-02):

```json
{
  "tipo": "SeleccionUnica",
  "id": "seleccion-empleado",
  "etiqueta": "¿Quién te atiende?",
  "props": {
    "campo": "empleadoId",
    "obligatorio": true,
    "opciones": [
      { "valor": "luis", "titulo": "Luis" },
      { "valor": null, "titulo": "Cualquiera disponible" }
    ]
  },
  "hijos": []
}
```

```json
{
  "tipo": "SeleccionFecha",
  "id": "seleccion-fecha",
  "etiqueta": "¿Qué día?",
  "props": {
    "campo": "fecha",
    "min": "2026-12-01",
    "max": "2026-12-31",
    "diasHabiles": ["mar", "mie", "jue", "vie", "sab"]
  },
  "hijos": []
}
```

Con el modelo del consultorio (`permitirElegirEmpleado: false`) el mismo `aPIM` produce **4 pasos**: no hay paso Empleado. Es la evidencia de PV-03 y PV-10 a nivel PIM: cambiar el modelo cambia la interfaz sin tocar código.

## 5.4 El intérprete vuelve a ejecutar `aPIM` en cada elección

El PIM no es fijo: depende del `contexto`. La página (`frontend/src/reservacion/FlujoReservacion.jsx`) guarda las elecciones del usuario y, en cada cambio, vuelve a ejecutar la cadena:

```
elección del usuario ─▶ contexto ─▶ aPIM ─▶ aPSM ─▶ Renderer
```

Por eso, al elegir un servicio, el paso Empleado se recalcula con los empleados que lo ofrecen; y al elegir a Ana, el selector de fecha solo deja sábados.

## 5.5 Cómo se verifica

`modelado/transformaciones/pruebas/aPIM.test.js` (20 pruebas, `node:test`):

- La estructura de §5.2 en orden y PV-01 (los 3 servicios con duración y precio).
- PV-02 y PV-03, más la variante "cualquiera disponible" y una elección inválida que se ignora.
- `min`, `max` y `diasHabiles`, incluida la zona horaria (las 21:00 en Ciudad de México ya son el día siguiente en UTC).
- **Conformidad con C3**: cada nodo de 10 variantes tiene exactamente las claves de C3 y las `props` de su tipo, sin `id` repetidos.
- Pureza: no modifica el modelo ni el contexto.
- El modelo del consultorio y la diferencia entre los dos negocios (PV-10).

## 5.6 Decisiones y limitaciones

- **`inicio` solo cuenta si cae en la fecha elegida** (y hay un servicio). Si el usuario cambia de día, una hora de otro día no aparece en el resumen ni marca "Horario" como completo.
- **"Tus datos" se marca completo con nombre y teléfono escritos**, sin validar el formato. Que el teléfono tenga 10 dígitos lo valida la página al avanzar (`frontend/src/render/validacion.js`) y el backend al registrar: el PIM describe qué se capturó, no si es válido.
- **"Confirmar" nunca queda `completo`.** No captura un dato: registra la cita. Cuando se registra, el flujo ya no muestra los pasos sino el `Mensaje` de éxito, así que no hay un estado en el que tenga sentido marcarlo.
- El `Mensaje` de éxito lleva un texto genérico ("Tu cita quedó registrada."). El detalle con fecha, hora y empleado depende de la respuesta del servidor y lo agrega la página.
