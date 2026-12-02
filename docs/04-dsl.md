# 04 · El DSL: metamodelo, sintaxis y semántica

> Amplía `docs/PROYECTO.md` §4. Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`; el contrato de formatos es `docs/CONTRATOS.md` (C1 y C2).

Un DSL tiene tres partes. Esta es su correspondencia en AgendaKit:

| Parte del DSL | Qué define | Dónde vive |
|---|---|---|
| **Sintaxis abstracta** | Qué conceptos existen y cómo se relacionan | Metamodelo: [`modelado/metamodelo/agendakit-1.0.schema.json`](../modelado/metamodelo/agendakit-1.0.schema.json) |
| **Restricciones** | Lo que el metamodelo estructural no puede expresar | [`modelado/validacion/restricciones.js`](../modelado/validacion/restricciones.js) |
| **Sintaxis concreta** | Cómo se escribe un modelo | JSON (ejemplos en [`modelado/ejemplos/`](../modelado/ejemplos/)) y formularios del editor |
| **Semántica** | Qué significa cada elemento | Por interpretación: lo que hace el intérprete (§5 de este documento) |

---

## 1. Sintaxis abstracta: el metamodelo

![Metamodelo de AgendaKit](diagramas/metamodelo-clases.svg)

*Fuente: [`diagramas/metamodelo-clases.mmd`](diagramas/metamodelo-clases.mmd)*

### 1.1 El JSON Schema cumple el papel de Ecore

En un proyecto con EMF, el metamodelo se escribe en **Ecore**: define clases, atributos, enumeraciones y cardinalidades, y las herramientas validan los modelos contra él. AgendaKit no usa EMF, así que el metamodelo se escribe como **JSON Schema (draft 2020-12)**, que cumple la misma función para modelos escritos en JSON:

| Concepto de Ecore | Equivalente en el JSON Schema |
|---|---|
| `EClass` | Un objeto con `$defs` (por ejemplo `Servicio`) |
| `EAttribute` y su tipo | Una propiedad con `type`, `pattern`, `minimum`, `maxLength`, etc. |
| `EEnum` | `enum` (`Dia`, `TipoNegocio`) |
| Cardinalidad `1..*`, `0..*` | `minItems` en un `array`, y la propiedad en `required` |
| Cardinalidad `0..1` | La propiedad no está en `required` |
| Contención (composición) | Propiedad cuyo valor es el objeto o la lista anidada |
| Clases sin atributos extra | `additionalProperties: false` en todos los objetos |
| Restricciones OCL | **No se expresan en el esquema**: las implementa `restricciones.js` (ver §2) |

El esquema es estructural: dice qué forma tiene un modelo. No puede comparar dos campos entre sí (`inicio < fin`) ni cruzar listas (que un empleado ofrezca servicios que existen). Eso queda a las restricciones.

### 1.2 Clases del metamodelo

| Clase | Definición en el esquema | Atributos | Cardinalidad dentro del modelo |
|---|---|---|---|
| `ModeloNegocio` | Raíz | `metamodelo` (siempre `"agendakit/1.0"`) | — |
| `Negocio` | `$defs/Negocio` | `id`, `nombre`, `tipo`, `zonaHoraria`, `telefono` | 1 |
| `BloqueHorario` | `$defs/BloqueHorario` | `dia`, `inicio`, `fin` | `horario`: 1..\*; `empleados[].horario`: 0..\* |
| `Servicio` | `$defs/Servicio` | `id`, `nombre`, `duracionMin`, `precio`, `descripcion` (opcional) | 1..\* |
| `Empleado` | `$defs/Empleado` | `id`, `nombre`, `servicios` (1..\*), `horario` | 1..\* |
| `Reglas` | `$defs/Reglas` | `anticipacionMinHoras`, `diasMaxAdelanto`, `intervaloMin`, `permitirElegirEmpleado` | 1 |
| `Presentacion` | `$defs/Presentacion` | `colorPrimario`, `mensajeBienvenida` (opcional) | 1 |

### 1.3 Tipos, enumeraciones y patrones

| Tipo del metamodelo | En el esquema | Valores permitidos |
|---|---|---|
| `Slug` | `$defs/Slug` | `^[a-z0-9-]{3,60}$` |
| `Hora` | `$defs/Hora` | `HH:MM` de 24 horas: `^([01][0-9]\|2[0-3]):[0-5][0-9]$` |
| `Dia` | `$defs/Dia` | `lun`, `mar`, `mie`, `jue`, `vie`, `sab`, `dom` |
| `TipoNegocio` | `$defs/TipoNegocio` | `barberia`, `consultorio`, `estetica`, `estudio`, `otro` |
| `ColorHex` | `colorPrimario` | `^#[0-9A-Fa-f]{6}$` |

Rangos de los atributos numéricos y de texto (de C1):

| Campo | Regla en el esquema |
|---|---|
| `negocio.nombre` | 1 a 80 caracteres |
| `negocio.zonaHoraria` | Solo `"America/Mexico_City"` |
| `negocio.telefono` | `^[0-9]{10}$` |
| `servicios[].duracionMin` | Entero mayor que 0 |
| `servicios[].precio` | Número mayor o igual que 0 |
| `reglas.anticipacionMinHoras` | Entero de 0 a 72 |
| `reglas.diasMaxAdelanto` | Entero de 1 a 90 |
| `reglas.intervaloMin` | 15, 30 o 60 |
| `presentacion.mensajeBienvenida` | Hasta 140 caracteres |

### 1.4 Decisiones de implementación del esquema

Puntos en los que el esquema concreta algo que el diseño inicial y C1 dejaban abierto:

| Decisión | Detalle | Estado |
|---|---|---|
| `servicios[].descripcion` | `PROYECTO.md` §4.1 la define como opcional (`[0..1]`); la tabla C1 no la lista. Se incluye como opcional, sin límite de longitud. | Por acordar con el Dev B y subir a C1 |
| `empleados[].horario` | Es **requerida** y puede ser una lista vacía (`minItems: 0`). Vacía significa que hereda el horario general. Un modelo que omita la propiedad es inválido. | Por acordar con el Dev B |
| Ids | Todos los ids (`negocio`, `servicios`, `empleados` y las referencias en `empleados[].servicios`) usan el patrón de `Slug`; C1 lo da explícitamente solo para `negocio.id`. | Por acordar con el Dev B |
| `duracionMin` múltiplo de 15 | No está en el esquema: lo valida `duracionValida`, para que el error lleve ese nombre (caso PV-07). | Decidido |
| Hora `24:00` | No se acepta. | — |

---

## 2. Restricciones (estilo OCL)

El esquema no puede expresar ciertas reglas, así que se documentan en OCL y se implementan en [`restricciones.js`](../modelado/validacion/restricciones.js), una función por invariante. Cada función recibe el modelo y devuelve un arreglo de errores `{ ruta, regla, mensaje }`.

```ocl
context Servicio
  inv duracionValida: self.duracionMin > 0 and self.duracionMin.mod(15) = 0
  inv precioNoNegativo: self.precio >= 0

context BloqueHorario
  inv rangoValido: self.inicio < self.fin

context ModeloNegocio
  inv idsServicioUnicos: self.servicios->isUnique(s | s.id)
  inv idsEmpleadoUnicos: self.empleados->isUnique(e | e.id)
  inv servicioConEmpleado: self.servicios->forAll(s |
        self.empleados->exists(e | e.servicios->includes(s.id)))

context Empleado
  inv serviciosExisten: self.servicios->forAll(id |
        ModeloNegocio.servicios->exists(s | s.id = id))
  inv horarioDentroDelGeneral: self.horario->forAll(b |
        ModeloNegocio.horario->exists(g | g.dia = b.dia
          and g.inicio <= b.inicio and b.fin <= g.fin))

context Reglas
  inv intervaloValido: Set{15, 30, 60}->includes(self.intervaloMin)
  inv adelantoValido: self.diasMaxAdelanto between 1 and 90
```

### 2.1 Dónde se implementa cada invariante

| Invariante | Contexto | Función en `restricciones.js` | Ruta del error | ¿La rechaza antes el esquema? |
|---|---|---|---|---|
| `duracionValida` | `Servicio` | [`duracionValida`](../modelado/validacion/restricciones.js#L53) | `servicios[i].duracionMin` | Solo la parte `> 0`; el múltiplo de 15 llega a la función |
| `precioNoNegativo` | `Servicio` | [`precioNoNegativo`](../modelado/validacion/restricciones.js#L69) | `servicios[i].precio` | Sí (`minimum: 0`) |
| `rangoValido` | `BloqueHorario` | [`rangoValido`](../modelado/validacion/restricciones.js#L85) | `horario[i].fin` y `empleados[e].horario[i].fin` | No |
| `idsServicioUnicos` | `ModeloNegocio` | [`idsServicioUnicos`](../modelado/validacion/restricciones.js#L101) | `servicios[i].id` (el repetido) | No |
| `idsEmpleadoUnicos` | `ModeloNegocio` | [`idsEmpleadoUnicos`](../modelado/validacion/restricciones.js#L105) | `empleados[i].id` (el repetido) | No |
| `servicioConEmpleado` | `ModeloNegocio` | [`servicioConEmpleado`](../modelado/validacion/restricciones.js#L109) | `servicios[i].id` | No |
| `serviciosExisten` | `Empleado` | [`serviciosExisten`](../modelado/validacion/restricciones.js#L125) | `empleados[e].servicios[i]` | No |
| `horarioDentroDelGeneral` | `Empleado` | [`horarioDentroDelGeneral`](../modelado/validacion/restricciones.js#L144) | `empleados[e].horario[i]` | No |
| `intervaloValido` | `Reglas` | [`intervaloValido`](../modelado/validacion/restricciones.js#L168) | `reglas.intervaloMin` | Sí (`enum`) |
| `adelantoValido` | `Reglas` | [`adelantoValido`](../modelado/validacion/restricciones.js#L180) | `reglas.diasMaxAdelanto` | Sí (`minimum` y `maximum`) |

> Los números de línea son del momento de escribir este documento. Si cambian, el nombre de la función sigue siendo la referencia. Todas las funciones también están en el arreglo `restricciones` al final del archivo, en este mismo orden.

**Duplicación entre esquema y restricciones.** Las tres filas marcadas "Sí" expresan la misma regla en las dos capas. Como `validarModelo` corre primero el esquema y solo ejecuta las restricciones si el esquema pasa, esas funciones no se disparan desde `validarModelo`: su error sale con `regla: "schema"` y no con el nombre del invariante. Las funciones existen y están probadas por separado. La decisión de qué capa lleva cada regla está abierta (ver §6).

### 2.2 Orden de validación

```
modelo ──▶ esquema (ajv) ──pasa──▶ restricciones ──▶ { valido, errores }
              │ falla
              └─▶ { valido: false, errores: [regla "schema"] }
```

1. Primero se valida contra el esquema. Si falla, se devuelven solo errores `schema`: las restricciones asumen que el modelo tiene la forma correcta y no se ejecutan.
2. Si el esquema pasa, se ejecutan **todas** las restricciones y se reúnen sus errores (no se detiene en el primero).

La función es [`validarModelo`](../modelado/validacion/validarModelo.js). Es pura y no usa APIs exclusivas de Node, así que funciona igual en el backend y en el navegador (la usa el editor, B-10).

### 2.3 Formato de los errores (contrato C2)

```json
{
  "ruta": "empleados[1].servicios[0]",
  "regla": "serviciosExisten",
  "mensaje": "El empleado \"Ana\" ofrece el servicio \"tinte\", pero ese servicio no existe. Créalo o quítalo de la lista de Ana."
}
```

- `ruta`: notación con puntos y corchetes. Para un modelo que ni siquiera es un objeto, la ruta es `(modelo)`; C2 no define este caso.
- `regla`: nombre del invariante o `schema`.
- `mensaje`: en español, dice qué está mal y, cuando se puede, cómo corregirlo.

### 2.4 Cómo comprobar un modelo

```bash
npm run validar -- modelado/ejemplos/barberia.json
```

Sale con código 0 si el modelo es válido, 1 si tiene errores y 2 si no se puede leer el archivo.

---

## 3. Sintaxis concreta

La misma sintaxis abstracta se puede escribir de **dos formas**:

1. **Textual (JSON).** El modelo es un documento JSON. En el editor aparece en una pestaña "JSON" editable.
2. **Formularios del editor (M3).** Campos para los datos del negocio, servicios, empleados, horarios, reglas y presentación. Ambas notaciones producen el mismo documento y se validan con el mismo `validarModelo`.

### 3.1 Ejemplo 1: barbería

Archivo: [`modelado/ejemplos/barberia.json`](../modelado/ejemplos/barberia.json), idéntico al ejemplo de `PROYECTO.md` §4.3.

```json
{
  "metamodelo": "agendakit/1.0",
  "negocio": {
    "id": "barberia-el-filo",
    "nombre": "Barbería El Filo",
    "tipo": "barberia",
    "zonaHoraria": "America/Mexico_City",
    "telefono": "2221234567"
  },
  "horario": [
    { "dia": "mar", "inicio": "10:00", "fin": "20:00" },
    { "dia": "mie", "inicio": "10:00", "fin": "20:00" },
    { "dia": "jue", "inicio": "10:00", "fin": "20:00" },
    { "dia": "vie", "inicio": "10:00", "fin": "21:00" },
    { "dia": "sab", "inicio": "09:00", "fin": "18:00" }
  ],
  "servicios": [
    { "id": "corte", "nombre": "Corte clásico", "duracionMin": 30, "precio": 150 },
    { "id": "barba", "nombre": "Arreglo de barba", "duracionMin": 15, "precio": 80 },
    { "id": "completo", "nombre": "Corte + barba", "duracionMin": 45, "precio": 210 }
  ],
  "empleados": [
    { "id": "luis", "nombre": "Luis", "servicios": ["corte", "barba", "completo"], "horario": [] },
    {
      "id": "ana",
      "nombre": "Ana",
      "servicios": ["corte"],
      "horario": [{ "dia": "sab", "inicio": "09:00", "fin": "14:00" }]
    }
  ],
  "reglas": {
    "anticipacionMinHoras": 2,
    "diasMaxAdelanto": 30,
    "intervaloMin": 15,
    "permitirElegirEmpleado": true
  },
  "presentacion": {
    "colorPrimario": "#1F2937",
    "mensajeBienvenida": "Agenda tu corte en menos de un minuto."
  }
}
```

### 3.2 Ejemplo 2: consultorio dental

Archivo: [`modelado/ejemplos/consultorio.json`](../modelado/ejemplos/consultorio.json). Es un negocio distinto escrito en el mismo DSL: es la evidencia de la factoría de software (la misma app produce otra página sin cambiar código, PV-10).

| Elemento | Barbería El Filo | Consultorio Dental Sonrisa |
|---|---|---|
| `negocio.tipo` | `barberia` | `consultorio` |
| `horario` general | mar a vie, sáb | lun a vie 09:00 a 18:00, sáb 09:00 a 14:00 |
| `servicios` | 3 de 15, 30 y 45 min | 3 de 30 y 60 min (dos con `descripcion`) |
| `empleados` | Luis (horario general) y Ana (solo sábados) | Dra. Ramírez (horario general) y Dr. Torres (lun, mié y vie de 10:00 a 16:00) |
| `reglas.intervaloMin` | 15 | 30 |
| `reglas.anticipacionMinHoras` | 2 | 24 |
| `reglas.diasMaxAdelanto` | 30 | 60 |
| `reglas.permitirElegirEmpleado` | `true` | `false` |
| `presentacion.colorPrimario` | `#1F2937` | `#0F766E` |

Con `permitirElegirEmpleado: false` el paso "Empleado" desaparece de la interfaz del consultorio (§5).

---

## 4. Ejemplos de modelos inválidos

Resultados reales de `validarModelo` sobre el modelo de la barbería con un solo cambio:

| Cambio | `regla` | `ruta` |
|---|---|---|
| Se quita `servicios` | `schema` | `servicios` |
| `negocio.tipo: "pizzeria"` | `schema` | `negocio.tipo` |
| `servicios[0].duracionMin: 20` | `duracionValida` | `servicios[0].duracionMin` |
| `empleados[1].servicios: ["tinte"]` | `serviciosExisten` (y `servicioConEmpleado` si el servicio quedó sin empleado) | `empleados[1].servicios[0]` |
| Horario de Ana el sábado de 09:00 a 19:00 | `horarioDentroDelGeneral` | `empleados[1].horario[0]` |
| Un empleado sin la propiedad `horario` | `schema` | `empleados[0].horario` |

---

## 5. Semántica

La semántica del DSL se define **por interpretación**: el significado de cada elemento es lo que el intérprete hace con él (ver `PROYECTO.md` §7). No hay un documento aparte que defina el comportamiento; el comportamiento es el del intérprete.

| Elemento del modelo | Significado (qué produce en la app) | Quién lo interpreta |
|---|---|---|
| `servicios[]` | Las opciones del paso "Elegir servicio" y la duración de la cita. | `aPIM` (Dev B); `disponibilidad.js` para la duración |
| `empleados[].servicios` | Qué empleados aparecen después de elegir un servicio. | `aPIM` (Dev B) |
| `horario` y `empleados[].horario` | Los bloques sobre los que se calculan los horarios libres. Un `horario` de empleado vacío hereda el general. | `disponibilidad.js` |
| `reglas.intervaloMin` | Cada cuántos minutos se ofrece un horario (10:00, 10:15…). | `disponibilidad.js` |
| `reglas.anticipacionMinHoras` | No se ofrecen horarios antes de `ahora` más ese número de horas (RD-04). | `disponibilidad.js` |
| `reglas.diasMaxAdelanto` | No se ofrecen fechas más allá de hoy más ese número de días (RD-05); es el `max` del selector de fecha. | `disponibilidad.js` y `aPIM` |
| `reglas.permitirElegirEmpleado = false` | El paso "Elegir empleado" **desaparece** de la interfaz; se asigna el primero disponible. | `aPIM` (Dev B) |
| `presentacion.colorPrimario` | El color de botones y acentos en ambos PSM. | `Renderer` (Dev B) |
| `presentacion.mensajeBienvenida` | Texto de bienvenida de la página. | `Renderer` (Dev B) |

Las filas de `anticipacionMinHoras`, `diasMaxAdelanto` y `mensajeBienvenida` amplían la tabla de `PROYECTO.md` §4.4 con lo que se desprende de RD-04, RD-05 y del metamodelo. Los archivos de la última columna todavía no existen: están previstos en `PROYECTO.md` §11.1 (`servicios/disponibilidad.js`, A-07) y en las tareas del Dev B (`aPIM`, `Renderer`).

---

## 6. Puntos abiertos y decisiones tomadas

- **Duplicación esquema y restricciones.** `precioNoNegativo`, `intervaloValido` y `adelantoValido` (y la parte `> 0` de `duracionValida`) las rechaza antes el esquema. Hay que decidir si se quitan del esquema, como se hizo con el múltiplo de 15, o se dejan como están.
- **`descripcion`, `horario` requerido e ids de slug.** Ver la tabla de §1.4: se acuerdan con el Dev B y, los que cambien el contrato, pasan por el proceso de `CONTRIBUTING.md`.
- **"Horario propio" del empleado (resuelto en A-07).** Si un empleado declara al menos un bloque de horario, su horario **reemplaza por completo** al general; si no declara ninguno, trabaja con el general (`backend/src/servicios/disponibilidad.js`, y lo mismo hace `aPIM` al calcular `diasHabiles`). Si Ana solo declara el sábado, no trabaja los martes.
