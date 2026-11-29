# AgendaKit — Generador de páginas de citas basado en modelos

> Proyecto final · Desarrollo Basado en Modelos (ITIS 600) · BUAP
> Equipo: 2 desarrolladores · Duración: 2 semanas
> Stack: React + Node/Express + PostgreSQL
> Enfoque MDD: **intérprete en tiempo de ejecución** (el modelo se lee y se renderiza al vuelo)

*(El nombre "AgendaKit" es provisional; cámbienlo si quieren.)*

---

## Índice

0. [Alcance del proyecto](#0-alcance-del-proyecto)
1. [CIM — Modelo independiente de la computación](#1-cim--modelo-independiente-de-la-computación)
2. [Modelo de dominio](#2-modelo-de-dominio)
3. [Modelo de tareas](#3-modelo-de-tareas)
4. [El DSL: metamodelo, sintaxis y semántica](#4-el-dsl-metamodelo-sintaxis-y-semántica)
5. [PIM de interfaz de usuario](#5-pim-de-interfaz-de-usuario)
6. [Transformación M2M: PIM → PSM Web / PSM Móvil](#6-transformación-m2m-pim--psm-web--psm-móvil)
7. [Intérprete y render (sustituye a M2T)](#7-intérprete-y-render-sustituye-a-m2t)
8. [Modelo de interacción y estados](#8-modelo-de-interacción-y-estados)
9. [Trazabilidad](#9-trazabilidad)
10. [Plan de validación](#10-plan-de-validación)
11. [Arquitectura técnica](#11-arquitectura-técnica)
12. [Plan de trabajo (2 semanas)](#12-plan-de-trabajo-2-semanas)
13. [Checklist de entrega](#13-checklist-de-entrega)
14. [Decisiones abiertas](#14-decisiones-abiertas)

---

## 0. Alcance del proyecto

La idea central: **cada negocio se describe con un modelo** (un documento JSON que sigue nuestro DSL). A partir de ese modelo, la aplicación construye en tiempo de ejecución la página pública de reservación, en versión **Web (escritorio)** y **Móvil**. Cambiar el modelo cambia la app; no se programa nada nuevo por negocio.

### Dentro del alcance

| # | Módulo | Descripción |
|---|---|---|
| M1 | Página pública de reservación | El cliente elige servicio → empleado (opcional) → fecha y hora → captura sus datos → confirma. Sin cuenta. |
| M2 | Panel del dueño | Ver citas del día/semana, confirmar, cancelar, marcar como completada. |
| M3 | Editor del modelo | Editar servicios, empleados, horarios y reglas; validar contra el metamodelo; **vista previa Web y Móvil lado a lado**; publicar. |
| M4 | Login | Solo para el dueño (correo + contraseña, JWT). |

### Fuera del alcance (límites explícitos)

- Notificaciones (correo, SMS, WhatsApp).
- Pagos o anticipos.
- Varias sucursales por negocio; **un dueño = un negocio**.
- Registro de clientes / historial del cliente.
- Citas recurrentes, listas de espera, días festivos personalizados.
- App nativa: el **PSM Móvil es la misma app React** con componentes móviles (se elige por ancho de pantalla).
- Una sola zona horaria (America/Mexico_City).
- Generación de código M2T (se documenta como trabajo futuro; ver §7).

> **Regla del equipo:** cualquier funcionalidad que no esté en la tabla de arriba se anota en "Trabajo futuro" de las conclusiones y no se implementa.

---

## 1. CIM — Modelo independiente de la computación

*Visión del problema, sin hablar todavía de software.*

### 1.1 Problema

Los negocios pequeños de servicios (barberías, consultorios, estudios de uñas o tatuajes) gestionan sus citas por WhatsApp, llamadas o libreta. Esto provoca:

- Citas empalmadas o dobles reservaciones.
- Tiempo del dueño perdido contestando "¿tienes espacio mañana a las 5?".
- Clientes que no saben qué servicios hay, cuánto duran o cuánto cuestan.

Cada negocio es distinto (servicios, duraciones, empleados, horarios), pero **todos siguen el mismo proceso**: elegir servicio → elegir quién lo atiende → elegir horario → apartar. Esa combinación de **proceso común + datos variables** es la que justifica un enfoque basado en modelos y una **factoría de software**: un solo sistema produce una página distinta para cada negocio.

### 1.2 Actores

| Actor | Descripción | Objetivo principal |
|---|---|---|
| Cliente | Persona que quiere una cita. No tiene cuenta. | Apartar un horario en pocos pasos desde su celular. |
| Dueño | Administra el negocio. | Configurar su negocio y controlar las citas. |
| Sistema | AgendaKit. | Interpretar el modelo y evitar conflictos de horario. |

### 1.3 Requisitos funcionales

| ID | Requisito | Actor |
|---|---|---|
| RF-01 | Consultar los servicios del negocio con duración y precio. | Cliente |
| RF-02 | Elegir empleado, o "cualquiera disponible", si el negocio lo permite. | Cliente |
| RF-03 | Ver solo los horarios realmente disponibles para el servicio y el empleado elegidos. | Cliente |
| RF-04 | Registrar una cita con nombre, teléfono y correo (opcional). | Cliente |
| RF-05 | Iniciar sesión como dueño. | Dueño |
| RF-06 | Ver citas por día y por semana. | Dueño |
| RF-07 | Cambiar el estado de una cita (confirmar, cancelar, completar). | Dueño |
| RF-08 | Editar el modelo del negocio (servicios, empleados, horarios, reglas, presentación). | Dueño |
| RF-09 | Validar el modelo contra el metamodelo y mostrar errores comprensibles. | Sistema |
| RF-10 | Mostrar la vista previa Web y Móvil del modelo antes de publicarlo. | Dueño |
| RF-11 | Impedir dos citas activas del mismo empleado que se empalmen. | Sistema |

### 1.4 Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | La página de reservación se puede usar en un celular de 360 px de ancho. |
| RNF-02 | Reservar una cita toma 5 pasos o menos. |
| RNF-03 | Accesibilidad básica: etiquetas en todos los campos, navegación con teclado, contraste AA, el estado no se comunica solo con color. |
| RNF-04 | Un cambio en el modelo se refleja en la página pública sin volver a desplegar código. |
| RNF-05 | Los mensajes de error dicen qué pasó y cómo corregirlo. |

---

## 2. Modelo de dominio

*Entidades y reglas del negocio. Va como diagrama de clases UML en la documentación (Enterprise Architect, yEd o el diagrama Mermaid de abajo).*

```mermaid
classDiagram
    class Negocio {
        id
        nombre
        tipo
        zonaHoraria
        telefono
    }
    class BloqueHorario {
        dia
        inicio
        fin
    }
    class Servicio {
        id
        nombre
        duracionMin
        precio
    }
    class Empleado {
        id
        nombre
    }
    class ReglasReserva {
        anticipacionMinHoras
        diasMaxAdelanto
        intervaloMin
        permitirElegirEmpleado
    }
    class Cita {
        inicio
        fin
        estado
        clienteNombre
        clienteTelefono
        clienteEmail
    }
    Negocio "1" *-- "1..*" Servicio
    Negocio "1" *-- "1..*" Empleado
    Negocio "1" *-- "1..*" BloqueHorario : horario general
    Negocio "1" *-- "1" ReglasReserva
    Empleado "1" *-- "0..*" BloqueHorario : horario propio
    Empleado "*" -- "1..*" Servicio : ofrece
    Cita "*" --> "1" Servicio
    Cita "*" --> "1" Empleado
    Negocio "1" -- "0..*" Cita
```

### 2.1 Reglas del dominio

| ID | Regla |
|---|---|
| RD-01 | Una cita solo puede asignarse a un empleado que ofrezca el servicio. |
| RD-02 | Una cita debe caer completa dentro del horario del empleado (o del general si el empleado no tiene uno propio). |
| RD-03 | Un empleado no puede tener dos citas activas (pendiente o confirmada) que se empalmen. |
| RD-04 | No se pueden reservar citas en el pasado ni con menos de `anticipacionMinHoras`. |
| RD-05 | No se pueden reservar citas a más de `diasMaxAdelanto` días. |
| RD-06 | `fin = inicio + duracionMin` del servicio. |

---

## 3. Modelo de tareas

*Qué necesita lograr cada usuario. En la entrega se dibujan con **CTTE** (ConcurTaskTrees). Aquí va la versión textual de los árboles.*

Notación: `>>` = secuencia · `[]` = elección · `[ ]` = opcional · `*` = iterativa

### T1 — Reservar cita (Cliente)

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

### T2 — Gestionar citas (Dueño)

```
Gestionar citas
├── Iniciar sesión
├── >> Elegir vista (día [] semana)
└── >> * Atender cita
        seleccionar cita >> (confirmar [] cancelar [] completar)
```

### T3 — Configurar negocio (Dueño)

```
Configurar negocio
├── Abrir editor
├── >> * Editar elemento (servicios [] empleados [] horario [] reglas [] presentación)
├── >> Validar modelo (sistema)
├── >> Revisar vista previa (Web [] Móvil)
└── >> Publicar
```

> El modelo de tareas es **más estable que la interfaz**: es lo que se usa en §10 para comprobar que la versión Web y la Móvil permiten completar las mismas tareas.

---

## 4. El DSL: metamodelo, sintaxis y semántica

Un DSL tiene tres partes: **sintaxis abstracta** (qué conceptos existen; la define el metamodelo), **sintaxis concreta** (cómo se escribe) y **semántica** (qué significa).

### 4.1 Sintaxis abstracta — Metamodelo

El metamodelo define qué puede expresar un modelo de negocio. Se implementa como un **JSON Schema** (el equivalente práctico de Ecore en EMF), más un **validador semántico** para las restricciones que JSON Schema no puede expresar (el equivalente de OCL).

```mermaid
classDiagram
    class ModeloNegocio {
        metamodelo : String
    }
    class Negocio {
        id : Slug
        nombre : String
        tipo : TipoNegocio
        zonaHoraria : String
        telefono : String
    }
    class BloqueHorario {
        dia : Dia
        inicio : Hora
        fin : Hora
    }
    class Servicio {
        id : Slug
        nombre : String
        duracionMin : Int
        precio : Decimal
        descripcion : String [0..1]
    }
    class Empleado {
        id : Slug
        nombre : String
        servicios : Slug [1..*]
    }
    class Reglas {
        anticipacionMinHoras : Int
        diasMaxAdelanto : Int
        intervaloMin : Int
        permitirElegirEmpleado : Bool
    }
    class Presentacion {
        colorPrimario : ColorHex
        mensajeBienvenida : String [0..1]
    }
    class TipoNegocio {
        <<enumeration>>
        barberia
        consultorio
        estetica
        estudio
        otro
    }
    class Dia {
        <<enumeration>>
        lun
        mar
        mie
        jue
        vie
        sab
        dom
    }
    ModeloNegocio *-- "1" Negocio
    ModeloNegocio *-- "1..*" BloqueHorario : horario
    ModeloNegocio *-- "1..*" Servicio
    ModeloNegocio *-- "1..*" Empleado
    ModeloNegocio *-- "1" Reglas
    ModeloNegocio *-- "1" Presentacion
    Empleado *-- "0..*" BloqueHorario : horario
```

### 4.2 Restricciones (estilo OCL)

Las restricciones se documentan en OCL y se implementan en `modelado/validacion/restricciones.js`.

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

Cada restricción produce un error con **ruta + mensaje que permite corregir**:

```json
{
  "ruta": "empleados[1].servicios[0]",
  "regla": "serviciosExisten",
  "mensaje": "El empleado \"Ana\" ofrece el servicio \"tinte\", pero ese servicio no existe. Créalo o quítalo de la lista de Ana."
}
```

### 4.3 Sintaxis concreta — Ejemplo de modelo

Sintaxis textual (JSON). En el editor (M3) también hay una **sintaxis concreta en formularios**: dos notaciones para la misma sintaxis abstracta.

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
      "id": "ana", "nombre": "Ana", "servicios": ["corte"],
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

> Preparen **dos modelos de ejemplo de negocios distintos** (por ejemplo, barbería y consultorio dental) para demostrar que la misma app produce dos páginas diferentes. Es la evidencia de la factoría de software.

### 4.4 Semántica

La semántica del DSL se define **por interpretación**: el significado de cada elemento es lo que el intérprete hace con él.

| Elemento del modelo | Significado (qué produce en la app) |
|---|---|
| `servicios[]` | Las opciones del paso "Elegir servicio" y la duración de la cita. |
| `empleados[].servicios` | Qué empleados aparecen después de elegir un servicio. |
| `horario` / `empleados[].horario` | Los bloques sobre los que se calculan los horarios libres. |
| `reglas.intervaloMin` | Cada cuántos minutos se ofrece un horario (10:00, 10:15…). |
| `reglas.permitirElegirEmpleado = false` | El paso "Elegir empleado" **desaparece** de la interfaz; se asigna el primero disponible. |
| `presentacion.colorPrimario` | El color de botones y acentos en ambos PSM. |

---

## 5. PIM de interfaz de usuario

*Qué debe hacer la interfaz, sin decir con qué componentes. Siguiendo el marco **Camaleón**:*

| Nivel Camaleón | En AgendaKit |
|---|---|
| Tareas y conceptos | Modelo de tareas (§3) + modelo de negocio (§4) |
| UI abstracta (**PIM**) | Árbol de interactores abstractos, generado con `aPIM(modelo)` |
| UI concreta (**PSM**) | Árbol de componentes Web o Móvil, generado con `aPSM(pim, plataforma)` |
| UI final | Componentes React renderizados en el navegador |

### 5.1 Interactores abstractos (vocabulario del PIM)

| Interactor | Intención |
|---|---|
| `Flujo` | Secuencia de pasos con avance y retroceso. |
| `Paso` | Una etapa del flujo con un objetivo. |
| `SeleccionUnica` | Elegir una opción de un conjunto. |
| `SeleccionFecha` | Elegir un día dentro de un rango permitido. |
| `SeleccionHorario` | Elegir una hora de una lista calculada. |
| `Formulario` / `Campo` | Capturar datos, con tipo y obligatoriedad. |
| `Resumen` | Mostrar las elecciones actuales. |
| `Accion` | Ejecutar una orden (primaria o secundaria). |
| `Mensaje` | Informar éxito, error o aviso. |
| `ListaDatos` | Mostrar una colección de registros con acciones. |
| `Navegacion` | Moverse entre secciones. |
| `Confirmacion` | Pedir confirmación antes de una acción destructiva. |

### 5.2 PIM del flujo de reservación (generado desde el modelo)

```
Flujo "Reservar"
├── Paso "Servicio"   → SeleccionUnica(origen: modelo.servicios, muestra: nombre, duración, precio)
├── Paso "Empleado"   → SeleccionUnica(origen: empleados que ofrecen el servicio, + "Cualquiera")
│                        ⚠ solo existe si reglas.permitirElegirEmpleado = true
├── Paso "Horario"    → SeleccionFecha(rango: hoy … hoy + diasMaxAdelanto)
│                        SeleccionHorario(origen: API disponibilidad)
├── Paso "Tus datos"  → Formulario[ Campo(nombre, texto, obligatorio),
│                                   Campo(telefono, telefono, obligatorio),
│                                   Campo(email, email, opcional) ]
├── Paso "Confirmar"  → Resumen + Accion(primaria: "Confirmar cita")
└── Mensaje(éxito)    → "Tu cita quedó registrada para el sábado 5 a las 10:30 con Luis."
```

Ejemplo de cómo se representa el PIM en código (un nodo):

```json
{
  "tipo": "SeleccionUnica",
  "id": "paso-servicio",
  "etiqueta": "¿Qué servicio quieres?",
  "obligatorio": true,
  "opciones": [
    { "valor": "corte", "titulo": "Corte clásico", "detalle": "30 min · $150" }
  ]
}
```

---

## 6. Transformación M2M: PIM → PSM Web / PSM Móvil

Formalización:

- `T_PIM : ModeloNegocio → PIM_UI`
- `T_Web : PIM_UI → PSM_Web`
- `T_Movil : PIM_UI → PSM_Movil`

La plataforma se decide por el **contexto de uso** (ancho de pantalla: `< 768 px` = Móvil). En el editor se ejecutan **las dos transformaciones a la vez** para la vista previa.

### 6.1 Reglas de transformación

| # | Interactor PIM | PSM Web (escritorio) | PSM Móvil | Decisión |
|---|---|---|---|---|
| R1 | `Flujo` | Stepper horizontal con todos los pasos visibles | Un paso por pantalla + barra de progreso + botón "Atrás" | Transformar |
| R2 | `SeleccionUnica` | Rejilla de tarjetas (3 columnas) | Lista vertical a ancho completo | Transformar |
| R3 | `SeleccionFecha` | Calendario mensual | Tira horizontal desplazable de días | Transformar |
| R4 | `SeleccionHorario` | Rejilla de chips | Chips en 2 columnas, área táctil ≥ 44 px | Transformar |
| R5 | `Formulario` | 2 columnas | 1 columna, `type="tel"` / `type="email"` para el teclado correcto | Transformar |
| R6 | `Campo` | `<label>` + `<input>` | `<label>` + `<input>` | **Conservar** |
| R7 | `Resumen` | Panel lateral fijo | Hoja inferior colapsable | Transformar |
| R8 | `Accion` (primaria) | Botón al final del paso | Botón fijo abajo, ancho completo | Transformar |
| R9 | `ListaDatos` | Tabla con columnas | Tarjetas apiladas | Transformar |
| R10 | `Navegacion` | Barra lateral | Barra de pestañas inferior | Transformar |
| R11 | `Confirmacion` | Modal | Hoja a pantalla completa | Transformar |
| R12 | Vista semanal del panel | Rejilla semana × horas | **Sin equivalencia directa** → agenda por día con selector de día | **Reemplazar** (rediseño) |

> **R12 es el caso que piden las diapositivas:** una rejilla de 7 días no cabe en 360 px, así que no se traduce, se rediseña conservando la tarea ("ver qué citas hay y atenderlas").

### 6.2 Qué se preserva siempre (contra la pérdida semántica)

Todas las reglas deben conservar:
- **Estructura:** los mismos pasos, en el mismo orden.
- **Comportamiento:** las mismas validaciones y la misma llamada a la API.
- **Navegación:** se puede avanzar, retroceder y cancelar.
- **Semántica:** "Confirmar cita" en ambas plataformas valida → registra → confirma. No es "solo un botón".

### 6.3 Implementación

Las reglas viven en un registro, una función por interactor:

```js
const reglasMovil = {
  Flujo: (nodo, t) => ({ componente: 'FlujoPorPantallas', hijos: nodo.hijos.map(t) }),
  SeleccionUnica: (nodo) => ({ componente: 'ListaVertical', props: nodo }),
  SeleccionFecha: (nodo) => ({ componente: 'TiraDias', props: nodo }),
};

export function aPSM(pim, plataforma) {
  const reglas = plataforma === 'movil' ? reglasMovil : reglasWeb;
  const t = (nodo) => {
    const regla = reglas[nodo.tipo];
    if (!regla) throw new Error(`Sin regla ${plataforma} para ${nodo.tipo}`);
    return regla(nodo, t);
  };
  return t(pim);
}
```

---

## 7. Intérprete y render (sustituye a M2T)

En lugar de generar archivos de código (M2T), AgendaKit **interpreta** el modelo en tiempo de ejecución. Esto corresponde a la Unidad 4 del programa:

| Unidad 4 | Pieza de AgendaKit |
|---|---|
| 4.1 Editores | Editor del modelo (M3): formularios + pestaña JSON |
| 4.2 Intérpretes | `aPIM` lee el modelo y produce el PIM |
| 4.3 Máquinas de transformación | `aPSM` aplica las reglas R1–R12 |
| 4.4 Render | `Renderer` asigna cada nodo PSM a un componente React |

Cadena completa:

```
modelo.json ──validar──▶ ModeloNegocio válido
     ──aPIM (M2M)──▶ PIM_UI
     ──aPSM (M2M)──▶ PSM_Web | PSM_Movil
     ──Renderer──▶ componentes React en pantalla
```

**Justificación (para la documentación):** el intérprete permite que un cambio en el modelo se vea al instante (RNF-04) y hace posible la vista previa del editor. La desventaja frente a M2T es que la app depende del intérprete en ejecución y no produce código independiente. Se menciona como trabajo futuro: un generador M2T que exporte la página de un negocio como sitio estático.

---

## 8. Modelo de interacción y estados

### 8.1 Estados de una cita

```mermaid
stateDiagram-v2
    [*] --> Pendiente : cliente confirma
    Pendiente --> Confirmada : dueño confirma
    Pendiente --> Cancelada : dueño cancela
    Confirmada --> Completada : dueño marca atendida
    Confirmada --> Cancelada : dueño cancela
    Completada --> [*]
    Cancelada --> [*]
```

Solo `Pendiente` y `Confirmada` ocupan horario (RD-03). Al cancelar se libera el horario.

### 8.2 Interacción al confirmar una reservación

```mermaid
stateDiagram-v2
    [*] --> Capturando
    Capturando --> Validando : Confirmar cita
    Validando --> Registrada : horario libre
    Validando --> Capturando : datos inválidos
    Validando --> EligiendoHorario : horario ocupado
    EligiendoHorario --> Validando : elige otro horario
    Registrada --> [*]
```

| Situación | Respuesta del sistema | Estado resultante | Qué se conserva |
|---|---|---|---|
| Teléfono inválido | "El teléfono debe tener 10 dígitos." junto al campo | Capturando | Todo lo capturado |
| El horario se ocupó mientras el cliente llenaba sus datos | "Ese horario acaba de ocuparse. Elige otro; tus datos se guardaron." | EligiendoHorario | Servicio, empleado y datos del cliente |
| Cliente pulsa "Atrás" | Regresa al paso anterior | Paso anterior | Todas las elecciones |
| Reservación exitosa | Mensaje con fecha, hora y empleado | Registrada | — |

### 8.3 Estados del editor del modelo

```mermaid
stateDiagram-v2
    [*] --> Editando
    Editando --> Validando : cualquier cambio
    Validando --> Valido : sin errores
    Validando --> Invalido : errores
    Invalido --> Editando : corrige
    Valido --> Editando : sigue editando
    Valido --> Publicado : Publicar
    Publicado --> Editando : nuevo cambio
```

Con el modelo inválido, la vista previa muestra la última versión válida y el botón "Publicar" queda deshabilitado, con la lista de errores visible.

---

## 9. Trazabilidad

| Requisito | Elemento del modelo | Implementación | Prueba |
|---|---|---|---|
| RF-01 | `servicios[]` | `aPIM` → Paso "Servicio" | PV-01 |
| RF-02 | `reglas.permitirElegirEmpleado`, `empleados[].servicios` | `aPIM` (paso condicional) | PV-02, PV-03 |
| RF-03 | `horario`, `reglas`, RD-02, RD-04, RD-05 | `servicios/disponibilidad.js` | PV-04 |
| RF-09 | Metamodelo + restricciones OCL | `modelado/validacion` | PV-07 |
| RF-10 | `aPSM` Web + Móvil | Editor, vista previa doble | PV-08 |
| RF-11 | RD-03 | Restricción `EXCLUDE` en PostgreSQL + mensaje | PV-05 |
| RNF-01 | Reglas R1–R11 | PSM Móvil | PV-09 |
| RNF-04 | Intérprete en ejecución | Cadena §7 | PV-10 |

---

## 10. Plan de validación

Compilar no es validar. Se valida en seis dimensiones.

### 10.1 Casos de prueba funcionales

| ID | Caso | Resultado esperado |
|---|---|---|
| PV-01 | Abrir la página de la barbería | Aparecen los 3 servicios con duración y precio |
| PV-02 | Elegir "Corte + barba" | Solo aparece Luis (Ana no lo ofrece) |
| PV-03 | Publicar el modelo con `permitirElegirEmpleado: false` | El paso "Empleado" desaparece sin cambiar código |
| PV-04 | Consultar un sábado para Ana | Solo horarios de 09:00 a 13:30 (su servicio dura 30 min) |
| PV-05 | Dos clientes reservan el mismo horario | Uno se registra; el otro recibe el mensaje de horario ocupado |
| PV-06 | Reservar con 1 hora de anticipación | No se ofrece el horario (anticipación mínima: 2 h) |
| PV-07 | Poner `duracionMin: 20` en el editor | Error de la regla `duracionValida` con mensaje y ruta |
| PV-08 | Cambiar el color primario | Las dos vistas previas cambian al instante |
| PV-09 | Completar T1 en 360 px y en 1440 px | La tarea se completa en ambas, con el mismo número de pasos |
| PV-10 | Cargar el modelo del consultorio | Misma app, página distinta |

### 10.2 Las otras dimensiones

| Dimensión | Cómo se evalúa |
|---|---|
| Usabilidad | 3–5 compañeros reservan una cita sin ayuda; se mide el tiempo y los errores. |
| Accesibilidad | Lighthouse ≥ 90 en accesibilidad; recorrido completo solo con teclado. |
| Consistencia | Tabla de T1, T2 y T3: ¿se completan igual en Web y en Móvil? |
| Rendimiento | La página de reservación carga en menos de 2 s en red 4G simulada. |
| Experiencia por plataforma | Revisión con la lista de "qué cambia en una migración" (layout, entrada táctil, navegación). |

---

## 11. Arquitectura técnica

### 11.1 Estructura de carpetas (monorepo con npm workspaces)

```
agendakit/
├── docs/
│   ├── 01-cim.md
│   ├── 02-dominio.md
│   ├── 03-tareas.md
│   ├── 04-dsl.md
│   ├── 05-pim.md
│   ├── 06-transformaciones.md
│   ├── 07-interprete.md
│   ├── 08-interaccion.md
│   ├── 09-trazabilidad.md
│   ├── 10-validacion.md
│   └── diagramas/
├── modelado/                  ← compartido entre front y back
│   ├── metamodelo/
│   │   └── agendakit-1.0.schema.json
│   ├── validacion/
│   │   ├── validarModelo.js
│   │   └── restricciones.js
│   ├── transformaciones/
│   │   ├── aPIM.js
│   │   ├── aPSM.js
│   │   └── reglas/
│   │       ├── web.js
│   │       └── movil.js
│   └── ejemplos/
│       ├── barberia.json
│       └── consultorio.json
├── backend/
│   └── src/
│       ├── app.js
│       ├── config/
│       ├── db/
│       │   ├── esquema.sql
│       │   └── pool.js
│       ├── middleware/
│       │   └── auth.js
│       ├── rutas/
│       ├── controladores/
│       └── servicios/
│           └── disponibilidad.js
└── frontend/
    └── src/
        ├── render/
        │   ├── Renderer.jsx
        │   ├── web/
        │   └── movil/
        ├── paginas/
        │   ├── Reservar.jsx
        │   ├── Login.jsx
        │   ├── Panel.jsx
        │   └── Editor.jsx
        ├── hooks/
        │   └── usePlataforma.js
        └── api/
```

### 11.2 Base de datos

El modelo del negocio se guarda completo en una columna `JSONB` (es el artefacto central). Las citas son datos operativos y van en tablas relacionales.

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

La restricción `EXCLUDE` implementa RD-03 en la base de datos: aunque dos clientes confirmen al mismo tiempo, solo una cita entra. `servicio_nombre` guarda una copia por si después el servicio se borra del modelo.

### 11.3 API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | — | Devuelve JWT |
| GET | `/api/n/:slug/modelo` | — | Modelo publicado del negocio |
| GET | `/api/n/:slug/disponibilidad?servicio=&empleado=&fecha=` | — | Horarios libres |
| POST | `/api/n/:slug/citas` | — | Crear cita (409 si el horario está ocupado) |
| GET | `/api/panel/citas?desde=&hasta=` | JWT | Citas del negocio |
| PATCH | `/api/panel/citas/:id` | JWT | Cambiar estado |
| GET | `/api/panel/modelo` | JWT | Modelo actual (para el editor) |
| PUT | `/api/panel/modelo` | JWT | Validar y publicar (422 con errores si es inválido) |

### 11.4 Cálculo de disponibilidad (resumen del algoritmo)

1. Tomar el horario del empleado para ese día (o el general si no tiene uno propio).
2. Generar inicios cada `intervaloMin` donde `inicio + duracionMin ≤ fin del bloque`.
3. Quitar los que choquen con citas activas del empleado.
4. Quitar los que estén antes de `ahora + anticipacionMinHoras`.
5. Con "cualquiera disponible": unir los horarios de todos los empleados que ofrecen el servicio y, al reservar, asignar el primero libre.

---

## 12. Plan de trabajo (2 semanas)

El trabajo se reparte entre **dos desarrolladores**. El detalle de tareas, dependencias y criterios de aceptación está en:

- [`docs/tareas/DEV-A.md`](tareas/DEV-A.md): modelado y backend (A-01…A-13).
- [`docs/tareas/DEV-B.md`](tareas/DEV-B.md): transformaciones y frontend (B-01…B-12).
- [`docs/CONTRATOS.md`](CONTRATOS.md): formatos compartidos que permiten trabajar en paralelo.

| Hito | Día | Criterio |
|---|---|---|
| H0 | 1 | Repo listo, contratos revisados, `npm run dev` funciona |
| H1 | 5 | Reservar una cita de punta a punta en Web y Móvil |
| H2 | 8 | Panel con login y editor con vista previa doble |
| H3 | 10 | Pruebas ejecutadas, documentación completa, demo ensayada |

### Guion de demo (5 min)

1. Página de la barbería en el celular → reservar una cita.
2. Misma página en escritorio → mostrar las mismas tareas con otra representación.
3. Panel → confirmar la cita.
4. Editor → desactivar "elegir empleado" y cambiar el color → vista previa doble → publicar → el paso desaparece en vivo.
5. Editor → introducir un error (`duracionMin: 20`) → mostrar el mensaje del metamodelo.
6. Cargar el modelo del consultorio → misma app, otra página (factoría de software).

---

## 13. Checklist de entrega

**Documentación**
- [ ] CIM: problema, actores, RF, RNF
- [ ] Diagrama de clases del dominio + reglas
- [ ] Árboles de tareas en CTTE (T1, T2, T3)
- [ ] Metamodelo (diagrama + JSON Schema)
- [ ] Restricciones OCL
- [ ] Sintaxis concreta: 2 modelos de ejemplo
- [ ] Tabla de semántica
- [ ] PIM del flujo de reservación
- [ ] Tabla de reglas M2M (R1–R12) con decisión conservar/transformar/reemplazar
- [ ] Explicación de la cadena intérprete/render y por qué sustituye a M2T
- [ ] Diagramas de estados (cita, reservación, editor)
- [ ] Matriz de trazabilidad
- [ ] Resultados de las pruebas PV-01…PV-10 + usabilidad + accesibilidad
- [ ] Conclusiones: qué se automatizó, qué no, trabajo futuro

**Software**
- [ ] Reservación funcionando en Web y Móvil
- [ ] Panel del dueño con login
- [ ] Editor con validación y vista previa doble
- [ ] Dos negocios de ejemplo cargados
- [ ] README con instrucciones para correrlo

---

## 14. Decisiones abiertas

- [ ] Nombre definitivo del proyecto.
- [ ] Tipos de negocio para los dos modelos de ejemplo.
- [ ] Formato de entrega de la documentación que pide el profesor (PDF, Word, wiki del repo).
- [ ] ¿La herramienta de diagramas es libre o el profesor pide Enterprise Architect / CTTE / EMF?
- [ ] Confirmación de citas: ¿manual por el dueño (como está ahora) o automática?
